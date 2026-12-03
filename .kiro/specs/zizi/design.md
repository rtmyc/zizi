# ZIZI design

## 1. Overview

```mermaid
flowchart LR
  CAM[Camera] --> MG[Motion gate]
  MG --> DET[Person detector]
  DET --> TR[Tracker]
  TR --> ST[(Zustand store)]
  ST --> TS[trackerSource]
  TS --> OWL[Owl controller and SVG]
  PS[pointerSource] --> OWL
  MG --> BR[Brain]
  TR --> BR
  BR --> WS[Watch session]
  WS --> ST
  WS --> SNAP[Snapshot]
  SNAP --> DB[(IndexedDB)]
  SNAP --> NET[Network and queue]
  NET --> LAM[Lambda]
  LAM --> REK[Rekognition]
  LAM --> PUSH[Web Push]
  PUSH --> PHONE[Owner phone]
```

watchSession owns the wiring (see structure.md). The brain is pure. The owl only ever sees a target source.

Watching belongs to the app, not to a page. The video element lives in an app level layer (components/watch/WatchLayer) outside the routes. On /watch it fills the screen. On every other route it stays rendered but visually hidden (fixed, one pixel, transparent, never display none) so frames keep flowing, and a Watching indicator with a Stop button is shown. The camera, the vision loop and later the brain keep running when the owner moves between ZIZI routes. The camera stops only on Stop, when the site closes, or by the background release. The wake lock and the alarm sound work on any route while watching. Start and stop races stay guarded by the camera manager's generation counter.

Background release: browsers freeze hidden pages and Android blocks background camera use, so ZIZI cannot watch while the page is hidden. When the page has been hidden for 10 seconds, the session stops every track so the camera light goes off. A return within 10 seconds keeps the stream and calls ensureLive(). After a release, becoming visible restarts the camera automatically (the permission is already granted) and resumes the vision loop. A polite notice reads "Zizi stopped watching while this page was in the background, from HH:MM to HH:MM." and dismisses itself after 8 seconds. If the restart fails, the matching camera error is shown with Retry. The duration is taken from timestamps on return, so it applies even when the browser froze the page timers.

Watch view: ZIZI is a watcher, not a mirror, so the camera picture is never shown while watching. The video element stays in the app level layer and is hidden by opacity, never removed. Three views on /watch. Dark (default): near black, grain and vignette, the video at opacity 0. Aim: right after the camera starts or switches, the video fades in inside a rounded frame with the prompt "Point me at what you want watched, then tap Done."; Done fades it to darkness and a control reopens it. Debug: the feed fills the screen with the person boxes, the face box and the gaze point. The default camera is the front camera so the screen faces the people being watched. Coordinates are mirrored for the front camera, and a switch control flips between front and back.

## 2. Module interfaces

```ts
// core/camera
type CameraErrorCode = 'not-allowed' | 'not-readable' | 'not-found' | 'overconstrained' | 'insecure-context' | 'unknown';
type CameraStatus =
  | { kind: 'idle' }
  | { kind: 'starting' }
  | { kind: 'live'; facing: 'environment' | 'user' | 'unknown'; width: number; height: number }
  | { kind: 'error'; code: CameraErrorCode };

interface CameraManager {
  start(video: HTMLVideoElement, facing?: 'environment' | 'user'): Promise<void>; // default 'user'; a different facing restarts the stream; retries once with default constraints
  ensureLive(): Promise<void>; // after visibilitychange
  stop(): void; // stops every track
  onStatus(listener: (status: CameraStatus) => void): () => void;
}

// core/vision (video space, normalised 0 to 1, origin top left)
interface MotionReading { moving: boolean; level: number; centroid: { x: number; y: number } | null; luminance: number }
interface MotionGate { sample(video: HTMLVideoElement): MotionReading; reset(): void }
interface Box { x: number; y: number; w: number; h: number }
interface Detection { box: Box; score: number }
interface PersonDetector {
  load(preferred: 'GPU' | 'CPU'): Promise<{ delegate: 'GPU' | 'CPU' }>;
  detect(video: HTMLVideoElement, nowMs: number): Detection[]; // nowMs must strictly increase (unverified MediaPipe VIDEO mode rule)
  close(): void;
  readonly raw: RawDetection | null; // the model answer before our mapping, for the debug panel
}
interface RawDetection { count: number; topScore: number | null; topCategory: string | null; topBox: Box | null } // topBox in pixels
interface FaceObservation { box: Box; eyes: { x: number; y: number } } // eyes: midpoint of keypoints 0 and 1
interface FaceDetectorModule { load(delegate: 'GPU' | 'CPU'): Promise<void>; detect(video: HTMLVideoElement, nowMs: number): FaceObservation[]; close(): void }
interface TargetState { x: number; y: number; size: number; confidence: number; present: boolean; lastSeenAt: number | null; aim: 'eyes' | 'head' }
// The tracker owns presence. present stays true until no detection has arrived for holdMs
// = min(1200, max(400, 2 * measured interval between the last two inferences)). While held, x and y stay at the last position.
interface Tracker { update(detections: Detection[], nowMs: number, faces?: FaceObservation[]): TargetState; reset(): void; readonly sampleIntervalMs: number }

// components/owl (stage space: the viewport, normalised 0 to 1)
interface GazeTarget { x: number; y: number; present: boolean; at: number; kind: 'person' | 'motion' | 'pointer'; aim?: 'eyes' | 'head'; light?: number }
interface TargetSource { subscribe(listener: (target: GazeTarget) => void): () => void }
type OwlState = 'sleeping' | 'waking' | 'idleDrift' | 'stirring' | 'locked' | 'alarm' | 'lost';
interface OwlProps { source: TargetSource; state: OwlState; size: 'full' | 'small'; reducedMotion: boolean }
// The state prop carries sleeping, waking, stirring and alarm (from the brain via owlStateFromBrain, or the page).
// The controller itself owns idleDrift, locked and lost, from the source's present changes.

// core/brain
type BrainState = 'ASLEEP' | 'STIRRING' | 'WATCHING' | 'CONFIRMING' | 'SEEN' | 'COOLDOWN';
type Verdict = 'confirmed' | 'dismissed' | 'unconfirmed' | 'queued';
type BrainInput =
  | { type: 'tick'; now: number; moving: boolean; personPresent: boolean /* the tracker's held present */; confidence: number; sampleIntervalMs: number }
  | { type: 'captured'; now: number; sightingId: string }
  | { type: 'captureFailed'; now: number }
  | { type: 'verdict'; now: number; sightingId: string; verdict: Verdict };
type BrainAction =
  | { type: 'setModel'; running: boolean }
  | { type: 'capture' }
  | { type: 'alarm'; verdict: Verdict }
  | { type: 'stopAlarm' };
interface BrainConfig {
  confirmDelayMs: number; lostMs: number; stirTimeoutMs: number; // no graceMs: the tracker holds presence
  verdictTimeoutMs: number; seenHoldMs: number; cooldownMs: number; dismissCooldownMs: number;
}
declare function step(ctx: BrainContext, input: BrainInput, cfg: BrainConfig): { ctx: BrainContext; actions: BrainAction[] };

// BrainContext holds state, enteredAt, dwellStartedAt, absentSince, lastMotionAt,
// pendingSightingId, capturedAt, seenAt and cooldownUntil. All times are numbers passed in.

// core/session, the narrow surface the store sees
interface WatchSession { start(video: HTMLVideoElement): Promise<void>; stop(): void }
interface ResumeNotice { fromMs: number; toMs: number }
interface SessionSink { // watchSession writes only through this
  setCamera(c: CameraStatus): void; setMotion(m: MotionReading): void; setTarget(t: TargetState): void;
  setVisionStats(s: VisionStats): void; setResumeNotice(n: ResumeNotice | null): void;
  // later: setBrainState(s: BrainState), setStatusLine(s: StatusLine)
}
// core/vision: the loop reports through its own sink and these shared types
type Delegate = 'GPU' | 'CPU';
type DetectorStatus = 'idle' | 'loading' | 'ready' | 'error';
interface VisionStats { detector: DetectorStatus; delegate: Delegate | null; inferenceMs: number; inferenceRate: number; boxes: Detection[] }

// core/storage
type SightingStatus = 'alerted' | 'confirmed' | 'queued' | 'dismissed' | 'unconfirmed';
interface Sighting {
  sightingId: string; capturedAt: number; label: string; confidence: number; status: SightingStatus;
  source: 'local' | 'received'; // local on the watcher, received on an owner phone
  image?: Blob;                 // local only
  text?: string;                // received only, the push text
}
```

Notes on the brain interface:

- `tick` is sent when an inference result arrives, and also by a session timer at least every 250 ms with the last known values, whether or not the model is running, so that timers still advance.
- `personPresent` is the tracker's held presence. The brain adds no grace of its own.
- `sampleIntervalMs` is the tracker's measured interval between the last two inferences, or 2000 while only the heartbeat runs.
- `confidence` is passed through for the sighting record. The tracker applies the score threshold, so the brain does not.
- Verdict to status: confirmed with notified true is alerted, confirmed with notified false is confirmed (card copy "Confirmed. No phone paired yet." with a link to pairing), queued is queued, dismissed is dismissed, unconfirmed is unconfirmed.
- Detector tuning: ?delegate=cpu and ?score=0.3 (0.05 to 0.95 only) are read once by config/demo.ts.

## 3. Store shape

- `target`: TargetState.
- `motion`: MotionReading (so trackerSource can feed the owl the motion centroid and the light level while stirring).
- `brainState`: BrainState.
- `statusLine`: asleep, stirring, watching, confirming, seen or queued.
- `settings`: confirmWithAws, confirmDelayMs, cooldownMs.
- `sound`: muted, unlocked.
- `camera`: CameraStatus.
- `aimOpen`: whether the aim view is open. It opens when the owner starts or switches the camera, and closes on Done.
- `resumeNotice`: ResumeNotice or null, set after an automatic restart.
- `debug`: enabled, fps, inferenceMs, inferenceRate, boxes, faces, raw, delegate, detector, face, scoreThreshold, buildId, updateWaiting.

The store also owns the session and the app level video element. attachVideo registers the element, and startWatching and stopWatching act on it. The element is held outside the state so it never triggers renders.

Vision loop: a 50 ms scheduler samples the motion gate every 100 ms and runs inference when it is due. Until the brain exists, the model runs while the motion gate is open, for 5 seconds after it closes, and while the tracker holds a person. A heartbeat inference runs every 2 seconds regardless. The interval between inferences is the smoothed inference cost divided by 0.35, clamped to 100 to 500 ms. Detection is skipped while the video is paused, readyState is below 2, videoWidth is 0 or the frame has not advanced. detectForVideo timestamps come from performance.now() and are forced to increase. A GPU failure on the first inferences reloads the CPU delegate once. The MediaPipe JS is loaded with a dynamic import, so it is a separate chunk.

## 4. Brain

Defaults: confirmDelayMs 1500 (demo 800), lostMs 1500, stirTimeoutMs 5000, verdictTimeoutMs 5000 (from captured), seenHoldMs 4000, cooldownMs 60000 (demo 15000), dismissCooldownMs 20000 (demo 8000).

Presence has one owner, the tracker. It holds present true until no detection has arrived for holdMs (see section 2), so one missed frame at 2 to 3 inferences a second never reaches the brain or the owl. The brain has no grace of its own. Effective lost time is the larger of lostMs and 3 times sampleIntervalMs, capped at 3000, counted from when held present goes false. The dwell timer resets as soon as held present goes false.

| From | Condition | To | Actions |
|---|---|---|---|
| ASLEEP | moving | STIRRING | setModel(true) |
| ASLEEP | personPresent (heartbeat inference) | WATCHING | setModel(true), start the dwell timer |
| STIRRING | personPresent | WATCHING | start the dwell timer |
| STIRRING | no motion and no person for stirTimeoutMs (any motion resets it) | ASLEEP | setModel(false) |
| WATCHING | held present for confirmDelayMs | CONFIRMING | capture, exactly once |
| WATCHING | held present false for longer than the effective lost time | STIRRING | none |
| CONFIRMING | captured | stays CONFIRMING, pending sightingId set, verdict timer starts | none (the session saves the sighting and asks for a verdict) |
| CONFIRMING | captureFailed | WATCHING | none, the dwell restarts |
| CONFIRMING | verdict confirmed | SEEN | alarm(confirmed) |
| CONFIRMING | verdict unconfirmed (Confirm with AWS off) | SEEN | alarm(unconfirmed) |
| CONFIRMING | verdict queued, or no verdict within verdictTimeoutMs of captured | SEEN | alarm(queued) |
| CONFIRMING | verdict dismissed | COOLDOWN for dismissCooldownMs from the verdict | none |
| SEEN | seenHoldMs elapsed | COOLDOWN, cooldownMs measured from capture | stopAlarm |
| COOLDOWN | cooldown elapsed | WATCHING if present (dwell restarts at zero), otherwise STIRRING | none |

Notes:

- Verdicts for any sightingId other than the pending one are ignored by the brain. The session still updates the stored sighting. A late verdict after a timeout updates the sighting record, not the brain.
- The session sends `unconfirmed` straight away when Confirm with AWS is off, and `queued` straight away when navigator.onLine is false. Otherwise it waits for the API, and verdictTimeoutMs (5000, from captured) applies. The local alarm therefore never waits long.
- The model stays on during SEEN and COOLDOWN so the owl keeps following the person.
- The status line maps brain states to asleep, stirring, watching, confirming and seen, and shows queued while in SEEN or COOLDOWN when the current sighting is queued.

## 5. Owl controller

| Owl state | When | Behaviour |
|---|---|---|
| sleeping | Landing, before the wake sequence | lids closed, faint disc, slow breathing |
| waking | Landing sequence, and when Watch starts | lids open slowly, one membrane sweep, pupils settle to the light level; the pointer is ignored until waking ends |
| idle drift | nothing detected (brain ASLEEP, or no pointer) | slow wandering gaze, long frozen holds of the head, breathing, a membrane sweep every 6 to 14 seconds, a distant hoot now and then |
| stirring | brain STIRRING | holds its breath; the head snaps on a stiff spring towards the motion centroid, then freezes |
| locked | target present (camera target, or pointer on Landing and About) | holds its breath; when it comes from idle drift or stirring, a brief side to side sway (about 0.8 seconds, the head bob owls use to judge distance), then follows the target on a soft spring; re-acquiring during the lost hold follows at once with no sway; pupils dilate further; heartbeat on Watch only |
| alarm | brain SEEN | pupils fully open, lids wide, a slight lean in, screech |
| lost | target was present and is now absent (including a finger lifting) | holds on the last seen position for 3 seconds, then eases into idle drift |

Head motion:

- One small hand written spring in a single animation frame loop, with per state stiffness and damping (stiff when stirring, soft when locked, quicker for a glance at the pointer). It exposes velocity for the roll, adds breathing and sway on top, clamps dt to 50 ms, and pauses when the tab is hidden.
- The owl stays in place and turns its head: only a small drift for depth (a few percent of its width), and never travels to the target. The head wrapper takes the transform.
- Roll (tilt) comes from the horizontal offset plus horizontal velocity, clamped to about 15 degrees.
- Yaw is faked by parallax (the eye layer shifts further than the facial disc layer) and a slight horizontal squash.
- Pupils never move inside the eyes. Pupil size comes from the luminance reading on Watch, or a fixed dark value elsewhere, plus a lock bonus.
- The membrane sweeps diagonally from the inner upper corner.
- Breathing is a slow additive rise and fall of about 1 to 2 percent over roughly 4 seconds.
- One loop for the one owl. It pauses when the page is hidden and resumes without a jump.
- Reduced motion as in requirements 16.3 and 16.4.

Video to stage mapping (trackerSource): compute the cover scale and crop offset from videoWidth, videoHeight and the stage size, mirror x for the front camera, and cache the result. Recompute only on resize, orientation change and loadedmetadata, never inside the animation loop.

### One owl: layer, placement and look

- components/owl/OwlLayer.tsx renders the one owl in an app level layer outside the routes, before the watch layer. It owns the controller and the attention source, and subscribes to the store through a transient subscription, never React state per frame.
- Hero placement on / and /watch: about 60 percent of the viewport width on a phone in portrait, clamped to 560 px and to 70 percent of the viewport height, centred slightly above the middle (44 percent). Perch placement on /sightings, /about and /pair: the layer measures the perch slot in components/layout/PageHeader.tsx (56 px tall on phones, 64 px on larger screens) and scales to it.
- The layer wrapper is one fixed element at hero size. Placement is a single transform (translate3d and scale) with a 700 ms ease transition. Reduced motion: a 180 ms crossfade, then the transform changes while hidden.
- Z order: the debug view video, then the owl, then the aim preview frame, then page content and the page header. The owl is pointer-events-none.
- Aim view on Watch: the owl is asleep and dimmed to 35 percent behind the preview. On Done, the preview fades to darkness and the owl wakes.
- Look, back to front: facial disc (faint, controllable opacity, thin rim, a few barring arcs), ear tufts (nearly black, rising slightly on lock and alarm), the eye layer (socket, halo, iris with a radial gradient, pupil, catchlight, upper lids with feathered edges, membranes), then the beak. Colours come from CSS variables only, gradients are defined once in defs, and there are no SVG filters. Pupils and catchlights never move inside the eyes. The eye layer shifts further than the disc for parallax.
- The owl directive until the brain exists: aim view open gives sleeping, camera live with motion and no person gives stirring, otherwise idle. The controller derives locked, lost and idle drift from the target. owlStateFromBrain.ts maps the brain once it exists.
- With debug on, a control forces each owl state.

### Attention source

components/owl/sources/attentionSource.ts combines three inputs and is polled by the controller each frame (tick), so there is exactly one loop.

- Person: from trackerSource, only while the camera is live. Pointer: from pointerSource. Motion: the centroid and level from trackerSource.
- The pointer wins while it has moved in the last 1.5 seconds (a finger down counts as moving). When it has been still for 1.5 seconds, or the finger lifts, attention blends back to a present person over about 1.2 seconds. With nobody present, it holds the pointer's last position for 2 seconds, then idle drift applies.
- While the brain is confirming or in alarm, the person always wins. Until the brain exists, this is never active. When the camera is off, only the pointer counts. ?owl=pointer forces pointer only.

### Steadiness rules

- Dead zone: changes under about 3 percent of the stage are ignored. Displacement is measured from the last accepted point, so slow movement still gets through.
- The accepted point is smoothed with a time constant of about 200 ms before it reaches the spring.
- A jump of more than 25 percent of the stage in one sample is accepted only if the next sample lands within 12 percent of it.
- Eyes versus head: the tracker accepts eyes only after a face is seen in 2 consecutive samples, and keeps the 500 ms rule for falling back to the head.
- The tracker matches the new box to the tracked box by overlap (intersection over union at least 0.1). A detection with no overlap is ignored unless the same new box appears in 2 consecutive samples, so the target never hops between people or onto a single false detection. Before this step the tracker chose the detection nearest the smoothed head point, which has no overlap test.
- Motion centroid: trusted only when the motion level is at least 0.025 of the frame, for 2 samples, smoothed, with at most one stirring snap per burst. A burst ends after 500 ms without trusted motion, and the owl then freezes for at least 1.5 seconds. With nobody present, the owl never chases camera noise.

### Captions

components/watch/captionEngine.ts picks a caption from what the detector knows: whether someone is present, their side (left, centre, right), whether their box is growing (at least 15 percent over about 2 seconds), how long they have been watched, whether they are moving, and how long ago they left. A caption changes at most every 2 seconds. The status word is derived the same way until the brain exists.

### Landing sequence

1. A black screen with one faint line "Tap to listen." and a small "Continue without sound".
2. After the choice: a few seconds of darkness as the ambience fades in (if sound is on), a distant hoot, then silence.
3. The eyes open slowly, the membrane sweeps once, the faint face appears and the pupils settle.
4. The owl drifts, searching, then locks onto the pointer or finger and follows.
5. "Zizi is watching." fades in with Start watching and What is Zizi?
6. On touch screens with no pointer, after drifting it turns to face straight out and holds, as if meeting the visitor's eyes (the controller's idle forward mode).
7. Reduced motion shortens the sequence to fades.

## 6. The ZIZI mark

One SVG source of truth in components/brand, used for the logo, the favicon and the generated PWA icons, plus the slow bob on pairing success. Shapes: a two-lobed pale grey facial disc on near black, two round yellow eyes with black pupils, a small dark hooked beak between them, and two feathered ear tufts angled outwards. It must read as an owl, not a cat, at 16 px.

## 7. IndexedDB

Database "zizi", version 1.

- `sightings`: keyPath sightingId. Fields as the Sighting type in section 2: capturedAt, label, confidence, status (alerted, confirmed, queued, dismissed or unconfirmed), source (local or received), and image or text. Index on capturedAt.
- `queue`: keyPath sightingId. Fields attempts, nextAttemptAt.
- `kv`: device identity and settings.

## 8. Service worker

- vite-plugin-pwa, injectManifest mode, our own web/src/sw.ts.
- Precache: app shell, icons, self-hosted fonts and sounds (mono MP3, kept small). models/ and wasm/ are excluded from the precache.
- Runtime cache: the model and every MediaPipe WASM file, CacheFirst, in their own cache, filled the first time Watch loads them. No precache size limit change is needed.
- First visit: a prompt registration may never control the first page, so the model could bypass the cache. sw.ts calls clients.claim() on activate, and the model loader waits for navigator.serviceWorker.controller for at most 3 seconds, then loads anyway (unverified).
- Watch shows the one time download size on first load. On Start watching the app calls navigator.storage.persist().
- Navigation falls back to index.html.
- registerType prompt, with clientsClaim and a SKIP_WAITING message handler. Disabled in dev. The app calls updateServiceWorker(true) only on navigation to a page other than Watch, and the debug overlay shows "update waiting".
- `push` saves the alert into the sightings store (source "received", push text, time) through core/storage, then shows the notification.
- `notificationclick` focuses an open ZIZI window, or opens /sightings?focus=sightingId.

## 9. Friday API contract (design only, do not build)

Device headers: X-Zizi-Device-Id and X-Zizi-Device-Secret. The first authenticated call registers the device.

- POST /v1/confirm (device headers). Body { sightingId, capturedAt, imageBase64 }. Returns { sightingId, verdict: 'confirmed' | 'dismissed' | 'unconfirmed', confidence, notified, reason?: 'capacity' }. Idempotent on sightingId.
- POST /v1/pairing-codes (device headers). Returns { code, expiresAt }.
- POST /v1/pairings. Body { code, subscription, label }. Returns { phoneId }. Pairing again replaces the existing phone. No device headers: the single use code is the credential.
- GET /v1/phones (device headers). Returns the paired phones.
- DELETE /v1/phones/{phoneId} (device headers).

Limits and validation:

- API stage throttling 5 requests a second with a burst of 10. Lambda timeout 10 seconds. No reserved concurrency (new accounts may not allow it, unverified).
- Global cost cap: a DynamoDB counter per UTC day. Rekognition runs only while the day's count is under 1,000. Over the cap, /v1/confirm returns verdict unconfirmed with reason capacity, and the watcher labels the sighting unconfirmed and still sounds its local alarm. New device registrations are capped at 100 a day. The API URL is public in the bundle and device ids are self issued, so per device limits alone do not bound cost.
- Pairing codes: 128 bit random, base64url, carried only in the QR URL, single use, expiry checked in code.
- Push endpoints: https only, and the host must be fcm.googleapis.com, updates.push.services.mozilla.com, web.push.apple.com or end in .notify.windows.com. A subscription is deleted when the push service answers 404 or 410.
- Validation: sightingId is a UUID, capturedAt is within 24 hours of now, the image starts with FF D8 FF and is at most 500 KB, the label is at most 40 characters.
- Logging: only sightingId, verdict, confidence and timings. Never images, secrets, pairing codes or subscription endpoints. Log retention 7 days.
- IAM, exactly: rekognition:DetectLabels on "*"; dynamodb:GetItem, PutItem, UpdateItem, DeleteItem and Query on the one table, no Scan; ssm:GetParameter on the one parameter.
- The CSP connect-src is narrowed from the execute-api wildcard to the exact API host once it exists.

Push payload (text only, under about 4 KB): { sightingId, capturedAt, text, confidence }. A received card says the snapshot stays on the watcher.

DynamoDB items:

| pk | sk | Holds |
|---|---|---|
| DEVICE#id | META | secret hash |
| DEVICE#id | PHONE#phoneId | subscription, label |
| PAIR#code | META | deviceId, expiresAt, ttl |
| DEVICE#id | SIGHTING#sightingId | verdict, notifiedAt, ttl |
| DEVICE#id | RATE#yyyymmddhh | count, ttl |
| GLOBAL#yyyymmdd | CONFIRMS | count, ttl |
| GLOBAL#yyyymmdd | DEVICES | count, ttl |

## 10. Camera errors

| Error | Message | Action |
|---|---|---|
| NotAllowedError | Explain how to allow the camera in the browser's site settings | Retry |
| NotReadableError | "Close other apps using the camera, then tap Retry." | Retry |
| NotFoundError, OverconstrainedError | Retry once automatically with default constraints, then show a message | Retry |
| insecure context | Explain that ZIZI needs a secure https link to use the camera | none |

## 11. Decisions log and open questions

| Decision | Reason |
|---|---|
| Hand written spring and one writer per value, Motion for sequences, not GSAP | The owl controller writes every per frame value from one loop, with per state spring settings and direct velocity for the roll. Motion is used for the landing sequence, the placement glide and UI transitions. GSAP's quickTo uses eases, not physical springs. |
| Tracker owns presence | The owl and the brain need the same debounced presence. Raw presence would flip the owl to lost on one missed frame and replay the sway. |
| Precache the shell only, model and WASM at runtime | Visitors who only read Landing never download the model. Runtime CacheFirst keeps it offline after the first watch. |
| registerType prompt | An automatic update could reload the page in the middle of a night watch. |
| Received alerts stored by the service worker | The owner phone then has a sightings list without a backend read. |
| MediaPipe ObjectDetector, EfficientDet-Lite0, people only | One small model with GPU and CPU delegates, and a person allowlist. |
| Self-hosted WASM and model | No CDN, and the app works offline. WASM is copied at build time and gitignored. The model is committed. |
| Main thread first | A reported importScripts failure for MediaPipe in module workers (issue 5257, current status unverified). Move to a worker only if inference visibly hurts the owl. |
| COCO-SSD fallback at 14:15 Thursday | A known alternative if MediaPipe does not produce person boxes in time. |
| Adaptive inference rate, 2 to 10 a second | Keeps inference under about 35 percent of main thread time on slow phones. |
| Motion gate and 2 second heartbeat | Cheap wake up signal, with the heartbeat catching slow walkers below the motion threshold. |
| Time based tracker smoothing | Same behaviour at any update rate. |
| Immediate queued and unconfirmed verdicts | The local alarm never waits for a network timeout when the browser is offline or Confirm with AWS is off. |
| Zustand with transient subscriptions | The UI renders from the store, and per frame values never touch React state. |
| vite-plugin-pwa injectManifest | Vite hashes asset names, so a hand-written precache list would go stale. Support for the current Vite major is unverified. |
| Spotted eagle-owl, not Verreaux's eagle-owl | Yellow eyes make dilation and the lock-on visible on black. Its soft hoot is also the one tied to the omen. |
| CPU delegate by default | On the test laptop the GPU delegate returned no detections and was slower than CPU. GPU behaviour per device is unverified, so ?delegate=gpu is opt in. |
| Aim at the head, then the eyes | A close person's box fills the frame, so its centre is the chin. The head point is the box top plus 12 percent of its height, and the eye midpoint from a face detector refines it. |
| Front camera by default, no picture shown | The screen must face the people being watched so they see the owl. A live camera view reads as a mirror, while darkness with eyes that follow you is unsettling. |
| Global daily cap on Rekognition | The API URL is public and device ids are self issued, so per device limits alone do not bound cost. |
| Cloudflare Pages through Git | The maintainer connects it in the dashboard. No deploy commands from the agent. |
| Secret and rate limits, not CORS | CORS does not stop scripts. |
| Idempotent confirm on sightingId | A queue retry never sends a second alert. |

Open questions:

- Fonts: proposed in Block 2 (self-hosted through @fontsource).
- Which Kiro hooks to create: proposed with the hooks task in Block 3.
- Whether Chrome grants navigator.storage.persist() to a site that is not installed (unverified).
- Whether the 3 second wait for a controlling service worker is enough on a slow first visit for the model to be cached (unverified, see section 8).
