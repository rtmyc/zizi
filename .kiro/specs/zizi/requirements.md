# ZIZI requirements

ZIZI turns an old phone or laptop into a night watcher. Owl eyes on screen follow a person in view, and a confirmed sighting alerts the owner's own phone.
It must be low data, offline tolerant and light. Reliability comes before features.
Tags: [Thu] is built on Thursday, [Fri] on Friday. "The ZIZI app" means the web app running on the watcher.

## Glossary

- **Watcher**: the old phone or laptop that runs ZIZI and watches.
- **Owner phone**: the phone that receives the alert, paired with the watcher.
- **Sighting**: one captured event, with a snapshot, time, label, confidence and status.
- **Snapshot**: a single still image taken from the camera for a sighting. No video is ever kept or sent.
- **Verdict**: the outcome of confirming a sighting: confirmed, dismissed, unconfirmed or queued.
- **Cooldown**: the quiet period after a sighting during which no new capture or alarm happens.
- **Target source**: anything that gives the owl a point to look at: the camera tracker, or the pointer.

## 1. Landing sequence and pointer following [Thu]

User story: as a visitor, I want the owl to wake and watch me, so that I feel the product before I read about it.

1.1 WHEN the Landing page loads, THE ZIZI app SHALL show a black screen with one faint line "Tap to listen." and a small "Continue without sound" option. After the choice, it SHALL show a few seconds of darkness (with the ambience fading in when sound is on, then a distant hoot, then silence), then the eyes SHALL open slowly, the membrane SHALL sweep once, the faint face SHALL appear and the pupils SHALL settle.
1.2 WHILE the owl is awake, THE ZIZI app SHALL let it drift, searching, then lock onto the mouse cursor or the touch point while a finger is down, and follow it. THE text "Zizi is watching." SHALL fade in with the buttons Start watching and What is Zizi?
1.3 WHEN the finger lifts, THE ZIZI app SHALL treat the target as gone and the owl SHALL enter its lost behaviour.
1.4 THE ZIZI app SHALL play no sound before the visitor chooses to listen with a tap.
1.5 WHERE the device has no pointer, THE ZIZI app SHALL, after drifting, turn the owl to face straight out and hold. WHERE prefers-reduced-motion is set, the sequence SHALL be shortened to fades.

## 2. Camera lifecycle [Thu]

User story: as an owner, I want the camera to start reliably and release cleanly, so that the watcher works and does not drain the phone.

2.1 WHEN the owner starts watching, THE ZIZI app SHALL open one camera stream from the front camera by default, keep that single stream for the whole session, and let the owner switch between the front and back cameras. Coordinates SHALL be mirrored for the front camera so the owl turns towards where a person stands relative to the screen.
2.2 WHEN the owner taps Stop, the camera restarts or the site closes, THE ZIZI app SHALL stop every track of the stream. WHILE watching, THE ZIZI app SHALL keep the camera and the vision loop running when the owner moves between routes, with the video in an app level layer, and SHALL show a Watching indicator with a Stop button on every route except Watch.
2.3 IF the camera fails to start, THEN THE ZIZI app SHALL show the matching message and action from the camera error table in design.md.
2.4 WHEN the page becomes hidden, THE ZIZI app SHALL pause the watcher, and IF it stays hidden for 10 seconds, THEN THE ZIZI app SHALL stop every track. WHEN the page becomes visible within 10 seconds, THE ZIZI app SHALL check that the track is live and restart it if not. WHEN it becomes visible after a release, THE ZIZI app SHALL restart the camera without a tap, announce politely that it stopped watching from HH:MM to HH:MM, dismiss the notice itself, and IF the restart fails, THEN show the matching camera error with Retry.
2.5 WHILE watching, THE ZIZI app SHALL hold a Screen Wake Lock on any route and re-acquire it after a visibility change. WHILE the mean luminance of the feed is low, THE ZIZI app SHALL show a low light tip.

## 3. Motion gate, person detection and tracking [Thu]

User story: as an owner, I want ZIZI to notice people cheaply and accurately, so that the phone stays cool and the owl follows the right thing.

3.1 THE ZIZI app SHALL difference a 64 by 48 greyscale copy of each sampled frame against the previous one, compare the result with an adaptive threshold above a running noise floor, and report moving, the motion centroid and the mean luminance.
3.2 WHILE the brain asks for the model, THE ZIZI app SHALL run person detection on the main thread (people only, up to 3 results, score about 0.3). Until the brain exists, the model SHALL run while the motion gate is open, for 5 seconds after it closes and while a person is held. WHILE asleep, it SHALL run one heartbeat inference every 2 seconds. THE ZIZI app SHALL adapt the inference rate between 2 and 10 a second, keeping person and face inference under about 35 percent of main thread time.
3.3 THE ZIZI app SHALL use the CPU delegate by default. WHERE the URL has ?delegate=gpu, THE ZIZI app SHALL use the GPU delegate, and IF it fails, THEN fall back to the CPU delegate. WHERE the URL has ?score=0.3 (or another value from 0.05 to 0.95), THE ZIZI app SHALL use it as the detection score threshold.
3.4 THE tracker SHALL aim at the head point (the box top plus 12 percent of its height, clamped to the frame), smooth its output with a time constant, and be the only owner of presence: present SHALL stay true until no detection has arrived for holdMs, the larger of 400 ms and twice the measured interval between the last two inferences, capped at 1200 ms. It SHALL report present, position, size, aim and when the target was last seen.
3.5 WHILE a person is present, THE ZIZI app SHALL run a lazily loaded face detector inside the same time budget. WHEN a face inside the tracked person was found in the last 500 ms, the target SHALL be the midpoint of its two eye keypoints, otherwise the head point, blended smoothly so the target never jumps.

## 4. Owl behaviour [Thu]

User story: as a viewer, I want the owl to move like a real owl, so that it feels alive and watchful.

4.1 THE ZIZI app SHALL render exactly one owl and run one animation loop, in an app level layer outside the routes. It SHALL be large and centred on / and /watch, and perched small (about 56 px tall on phones, 64 px on larger screens) in a shared page header on /sightings, /about and /pair, gliding between placements in about 700 ms with a compositor transform (a crossfade under reduced motion) and tracking while it moves.
4.2 THE owl SHALL keep the pupils fixed inside the eyes and stay in place, turning its head instead: a small drift for depth, roll from the horizontal offset and speed (clamped to about 15 degrees), and yaw faked by a slight horizontal squash with the eye layer shifting further than the facial disc. It SHALL aim at the filtered gaze target, the eyes when a face is visible and otherwise the head.
4.3 WHILE the pointer has moved in the last 1.5 seconds (or a finger is down), THE owl SHALL glance at it. WHEN it has been still for 1.5 seconds or the finger lifts, attention SHALL blend back to a present person over about 1.2 seconds. WHILE the brain is confirming or in alarm, the person SHALL always win. WHERE the camera is off, only the pointer SHALL count. WHERE the URL has ?owl=pointer, only the pointer SHALL count.
4.4 THE owl SHALL hold dead still until the target really moves: a dead zone of about 3 percent of the stage, smoothing with a time constant of about 200 ms, a jump of more than 25 percent accepted only if the next sample confirms it, and eyes accepted only after a face is seen in 2 consecutive samples. THE tracker SHALL follow the same person by matching boxes by overlap. THE motion centroid SHALL be trusted only above a minimum motion area, and stirring SHALL snap at most once per burst of motion, then freeze for at least 1.5 seconds.
4.5 WHEN the owl acquires a target from idle drift or stirring, THE owl SHALL sway for about 0.8 seconds and then follow, and SHALL not sway when re-acquiring during the 3 second lost hold. WHILE idle, it SHALL breathe, hold the head still for 4 to 9 seconds and sweep the membrane every 6 to 14 seconds. WHILE stirring, locked or in alarm, it SHALL hold its breath. THE facial disc SHALL grow clearer on lock and be clearest in alarm. THE loop SHALL pause while the page is hidden and resume without a jump.

## 5. Atmosphere, sound and mute [Thu]

User story: as a viewer, I want a dark, tense look and sound, so that the experience is scary and beautiful without being horror for its own sake.

5.1 THE ZIZI app SHALL never show the camera picture while watching. The Watch background SHALL be near black with animated film grain and a vignette, and no bounding boxes by default. The picture SHALL show only in the aim view and the debug view. The aim view SHALL open right after the camera starts or switches as a clear preview in a rounded frame reading "Point me at what you want watched, then tap Done.", fade to darkness on Done, and be reopened by a control on Watch.
5.2 WHERE debug is on, THE ZIZI app SHALL show the feed with the person boxes, the face box and the gaze point, and a panel with state, FPS, inference time and rate, delegate, face detector status, score threshold, aim, motion level, luminance, the raw model answer (detection count, top score and category, top raw box in pixels), build id and "update waiting" when a new service worker is waiting. While debug is on, the Watching indicator on other routes SHALL show the inference rate and motion level. THE ZIZI app SHALL log the push subscription JSON to the console in debug mode.
5.3 WHEN the owner has tapped at least once, THE ZIZI app SHALL play a low night ambience bed (dropping away just before a lock on), an occasional distant hoot when idle, a low heartbeat when locked on Watch, and a screech on every alarm the watcher raises (confirmed, queued or unconfirmed), never on dismissed.
5.4 THE ZIZI app SHALL provide a mute toggle that silences all sound.
5.5 THE ZIZI app SHALL show on Watch a caption line in the owl's voice (Quiet, Something moved, I see you, To the left, To the right, Closer, Hold still, Gone. I'm still watching) that changes at most every 2 seconds and is announced politely to screen readers, with the plain status word (asleep, stirring, watching, confirming, seen or queued) small beside it. The controls on Watch SHALL show on tap or pointer movement and fade after about 4 seconds of stillness.

## 6. Event brain and cooldown [Thu]

User story: as an owner, I want exactly one alarm per person passing, so that I trust each alert.

6.1 WHEN the tracker's held presence has lasted for the confirmation delay, THE ZIZI app SHALL request exactly one capture. The brain SHALL have no grace of its own.
6.2 THE ZIZI app SHALL treat the target as lost when held presence has been false for the larger of the lost time and 3 times the sample interval, capped at 3000 ms. THE session SHALL tick the brain at least every 250 ms whether or not the model is running.
6.3 WHEN a verdict arrives for the pending sighting, THE ZIZI app SHALL raise the matching alarm, or enter a shorter cooldown if it is dismissed. IF the browser is offline (navigator.onLine is false), THEN THE session SHALL send the verdict queued at once. IF Confirm with AWS is off, THEN it SHALL send unconfirmed at once. IF no verdict arrives within 5 seconds of the capture, THEN THE ZIZI app SHALL raise a queued alarm.
6.4 WHILE in cooldown, THE ZIZI app SHALL not capture or raise any alarm. WHEN the cooldown ends, THE ZIZI app SHALL restart the dwell at zero. A dismissed verdict SHALL start its shorter cooldown from the verdict.
6.5 THE ZIZI app SHALL ignore verdicts for any sighting other than the pending one in the brain, while still updating the stored sighting.

## 7. Snapshot and local sightings [Thu]

User story: as an owner, I want each event saved on the device, so that I can review what happened.

7.1 WHEN the brain requests a capture, THE ZIZI app SHALL take one snapshot about 640 px wide as a JPEG at quality 0.7 and save a sighting with its sightingId, time, label, confidence and status in IndexedDB.
7.2 IF the capture fails, THEN THE ZIZI app SHALL tell the brain, which SHALL restart the dwell.
7.3 WHEN a verdict arrives, including a late one, THE ZIZI app SHALL update the status of the stored sighting.
7.4 THE ZIZI app SHALL never record or store video.

## 8. Sightings page and settings [Thu]

User story: as an owner, I want to review sightings and tune ZIZI in one place, so that I can trust and adjust it.

8.1 THE ZIZI app SHALL list sightings newest first, each with snapshot, time, label, confidence and status (alerted, confirmed, queued, dismissed or unconfirmed): local sightings on a watcher, and received alerts on an owner phone. A confirmed sighting with no phone notified SHALL read "Confirmed. No phone paired yet." with a link to pairing. A received alert SHALL say the snapshot stays on the watcher. WHERE the URL has ?focus=sightingId, THE ZIZI app SHALL scroll to and highlight that sighting.
8.2 THE ZIZI app SHALL provide the settings Confirm with AWS (on by default), confirmation delay and cooldown.
8.3 THE ZIZI app SHALL show a QR code to pair a phone, and the paired phone with an unpair action. Pairing again SHALL replace the phone.
8.4 WHEN the owner chooses clear data, THE ZIZI app SHALL ask for confirmation, then delete the stored sightings and queue.

## 9. About page [Thu]

User story: as a visitor, I want to understand the story, the technology and the limits, so that I can trust ZIZI.

9.1 THE ZIZI app SHALL show the owl perched in the page header, still alive and looking at the visitor.
9.2 THE ZIZI app SHALL present the folklore and the flip, with the Sebele, Mundy, Fritz and Guerbois (2022) source, and the problem in Zimbabwe.
9.3 THE ZIZI app SHALL explain how it works with the layers simply illustrated, and state privacy and the honest limits: people only, some light needed, the screen must stay on and the phone should stay plugged in, people far from the camera look small so short range works best (the real range is unverified until measured), and the real one time download size. It SHALL also say that snapshots sent for confirmation are processed by Amazon Rekognition, and that AWS documents that it may use and store AI service content for service improvement unless the account opts out through an AWS Organizations AI services opt-out policy.
9.4 THE ZIZI app SHALL list the sound credits and link to the repo.

## 10. The ZIZI mark and icons [Thu]

User story: as a visitor, I want a recognisable owl mark, so that ZIZI looks like one product everywhere.

10.1 THE ZIZI app SHALL draw the mark from one SVG source: a front-on spotted eagle-owl head with a two-lobed pale grey facial disc, two round yellow eyes with black pupils, a small dark hooked beak and two outward ear tufts, legible at 16 px and clearly an owl.
10.2 THE ZIZI app SHALL use the mark as the logo, the SVG favicon and the generated icons (192 and 512 PNG, a maskable 512, a 180 apple-touch-icon).
10.3 THE mark SHALL be static everywhere except the pairing success screen, where it bobs slowly.

## 11. Demo mode [Thu]

User story: as a presenter, I want a fast flow, so that the full story fits in under 60 seconds.

11.1 WHERE the URL has ?demo=1, THE ZIZI app SHALL use louder sounds, a one tap debug overlay, a confirmation delay of about 0.8 seconds, a cooldown of 15 seconds and a dismiss cooldown of 8 seconds.
11.2 WHERE demo mode is off, THE ZIZI app SHALL use the normal defaults (1.5 seconds, 60 seconds, 20 seconds).

## 12. Offline use after the first watch [Thu]

User story: as an owner with weak data, I want ZIZI to watch with no network, so that power and network cuts do not stop it.

12.1 THE ZIZI app SHALL precache only the app shell, icons, fonts and sounds. WHEN Watch first loads the model and the MediaPipe WASM files, THE ZIZI app SHALL cache them at runtime, CacheFirst, in their own cache, and SHALL show their one time download size. WHEN the owner taps Start watching, it SHALL call navigator.storage.persist().
12.2 WHEN any route is reloaded offline, THE ZIZI app SHALL serve index.html. After one start of watching, a reload offline followed by Start watching SHALL work.
12.3 WHEN a new service worker is waiting, THE ZIZI app SHALL apply it only on navigation to a page other than Watch, never while watching.
12.4 THE ZIZI app SHALL serve its own fonts and scripts, with no CDN requests.

## 13. Confirm with AWS, local only mode, queue and idempotency [Fri]

User story: as an owner, I want alerts confirmed by AWS when possible and still sounded locally when not, so that I get fewer false alarms and never miss an event.

13.1 WHERE Confirm with AWS is on, WHEN a snapshot is captured, THE ZIZI app SHALL send it with its sightingId to the backend and apply the returned verdict.
13.2 WHERE Confirm with AWS is off, THE ZIZI app SHALL send nothing and sound a local alarm labelled unconfirmed.
13.3 IF the network is down, THEN THE ZIZI app SHALL sound the local alarm labelled unconfirmed and queued, keep the confirm in a queue, and retry on the online event, on app start and on one backoff timer.
13.4 THE backend SHALL be idempotent on sightingId, so that a retry never sends a second alert.

## 14. Pairing and push [Fri]

User story: as an owner, I want to pair my own phone by QR code, so that alerts reach me wherever I am.

14.1 WHEN the owner opens the pairing QR code, THE ZIZI app SHALL create a single use code that expires after 10 minutes.
14.2 THE /pair page SHALL explain what will happen, ask for notification permission only after the owner taps Allow, and handle success and every error, showing the ZIZI mark with a slow bob on success.
14.3 WHERE the owner phone is an iPhone that has not added ZIZI to the home screen, THE /pair page SHALL show a short list of text steps (iOS 16.4 or later).
14.4 WHEN a sighting is confirmed, THE backend SHALL send a text only Web Push under about 4 KB to the paired phone. WHEN the service worker receives it, it SHALL save the alert in the phone's sightings store with source "received". WHEN the notification is tapped, THE service worker SHALL focus an open ZIZI window, or open /sightings?focus=sightingId.
14.5 WHEN the owner unpairs a phone, THE backend SHALL delete its subscription.

## 15. Security limits [Fri]

User story: as an owner, I want the backend to resist abuse, so that nobody can spam my phone or spend my money.

15.1 WHEN a device is first seen, THE backend SHALL store a SHA-256 hash of its secret, and every later watcher call SHALL present both deviceId and deviceSecret.
15.2 THE backend SHALL reject payloads over 500 KB and a malformed deviceId, SHALL validate that sightingId is a UUID, capturedAt is within 24 hours of now, the image starts with the JPEG bytes FF D8 FF and the label is at most 40 characters, and SHALL limit each device to 60 confirm calls an hour.
15.3 THE backend SHALL issue 128 bit random base64url pairing codes carried only in the QR URL, accept each once, check expiry in code, accept a push subscription only from an https endpoint on a known push service host, and delete a subscription when the push service answers 404 or 410.
15.4 THE backend SHALL limit CORS to the app's origin. THE browser SHALL receive only VITE_API_BASE_URL and VITE_VAPID_PUBLIC_KEY.
15.5 THE backend SHALL run Rekognition only while that UTC day's confirm count is under 1,000, otherwise return unconfirmed with reason capacity, and SHALL cap new device registrations at 100 a day.

## 16. Privacy, accessibility, reduced motion and performance [Thu]

User story: as any user, I want ZIZI to respect my data, my settings and my phone, so that I can use it comfortably.

16.1 THE ZIZI app SHALL never send video off the device, and SHALL send a single snapshot only when Confirm with AWS is on.
16.2 THE ZIZI app SHALL use semantic, keyboard operable HTML, typed props, and visible focus.
16.3 WHERE prefers-reduced-motion is set, on Watch THE ZIZI app SHALL keep tracking with gentler springs and no sway, grain animation or breathing.
16.4 WHERE prefers-reduced-motion is set, on Landing and About THE ZIZI app SHALL turn off pointer following, breathing and the bob and face the owl forward. The membrane SHALL fade instead of sweeping, and the landing sequence SHALL be shortened.
16.5 THE owl SHALL run at 60 fps on desktop Chrome and on the Nothing Phone 4a, and SHALL stay smooth at 6x CPU throttling with ?delegate=cpu, where inference may drop to 2 to 3 a second.
