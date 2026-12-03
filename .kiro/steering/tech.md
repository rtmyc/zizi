---
inclusion: always
---

# ZIZI tech

## Frontend in /web

- React, TypeScript (strict), Vite, Tailwind CSS, Motion, Zustand, React Router, lucide-react, idb. A PWA with a web app manifest and a service worker.
- Versions installed at scaffold: react and react-dom 19.3.1, react-router 8.5.3, zustand 5.1.0, motion 14.14.0, lucide-react 1.87.0, idb 8.0.4, vite 8.4.1, @vitejs/plugin-react 6.3.1, typescript 7.0.2, tailwindcss and @tailwindcss/vite 4.3.5, oxlint 1.96.0, @mediapipe/tasks-vision 1.2.3. By their peer ranges, Vite 8 is the one major that @vitejs/plugin-react 6 (Vite 8 only), @tailwindcss/vite, vite-plugin-pwa 2.0.0 and vitest 5.1.2 all accept.

## Approved dependencies (anything else needs the maintainer's approval first)

- Web runtime: react, react-dom, react-router, zustand, motion, lucide-react, idb, @mediapipe/tasks-vision, qrcode, workbox-window (needed for the update prompt), and an @fontsource package for the chosen fonts.
- Web dev: vite, @vitejs/plugin-react, typescript, tailwindcss, @tailwindcss/vite, vite-plugin-pwa, @vite-pwa/assets-generator, workbox-build and the workbox modules sw.ts imports (such as workbox-precaching and workbox-routing), vitest, the @types packages needed, and oxlint, the lint setup of the official Vite React TypeScript template. web/.oxlintrc.json enables react/rules-of-hooks, react/exhaustive-deps and the typescript rules no-explicit-any, ban-ts-comment and no-non-null-assertion, because the hooks rules catch camera cleanup bugs.
- Backend: web-push (approved now, for the test push script in Block 3), @aws-sdk/client-rekognition, @aws-sdk/client-dynamodb, @aws-sdk/lib-dynamodb, @aws-sdk/client-ssm, esbuild, typescript, @types/aws-lambda.
- Only if the 14:15 model switch happens: @tensorflow/tfjs and @tensorflow-models/coco-ssd.

## Scripts and commands (Windows)

- This workspace is on Windows with PowerShell. Every script is plain Node (.mjs), never bash or PowerShell specific.
- npm scripts are cross platform: no cp, no rm -rf, no inline environment variables. Build time values are read from process.env inside vite.config.ts.
- Any command given to the maintainer is in PowerShell syntax. The maintainer runs npm run dev. The agent never starts a dev server or watcher.

## Decisions, with reasons

- Animation: the owl runs one requestAnimationFrame loop with a hand written spring inside the owl controller. The controller is the only writer of every per frame value: the head transform, the eye group parallax, pupil radius, lid position, membrane progress, tufts, the disc reveal and breathing. It writes directly to refs, with no React state per frame. Stiffness and damping are set per state, with a quicker setting for a glance at the pointer. Reason: one writer per value, per state spring settings and direct velocity for the roll. Motion (package "motion", imported from "motion/react") stays for the landing sequence, the placement glide and UI transitions, and is not used inside the owl. Not GSAP, because its quickTo uses durations and eases, not physical springs. On a phone, the real cost is what we animate, not the library (see the performance rules).
- Person detection: MediaPipe Tasks Vision ObjectDetector with EfficientDet-Lite0, running mode VIDEO, categoryAllowlist ["person"], maxResults 3, scoreThreshold 0.3 (tunable with ?score=0.3, values outside 0.05 to 0.95 are ignored). The default delegate is CPU. ?delegate=gpu opts into GPU for testing, and a GPU error falls back to CPU once. Reason: on the test laptop the GPU delegate returned no detections and was slower than CPU, and GPU behaviour per device is unverified. The delegate and score threshold show in the debug overlay, together with the raw model answer.
- Gaze target: the head, not the box centre: the box top plus 12 percent of its height, clamped to the frame. Face refinement: the MediaPipe FaceDetector (BlazeFace short range, float16, 229,746 bytes, from storage.googleapis.com/mediapipe-models) loads lazily when a person is first seen and runs only while a person is present, inside the same time budget. When a face inside the tracked person was found in the last 500 ms, the target is the midpoint of its two eye keypoints (keypoints 0 and 1). The tracker blends between head and eyes with a time constant, so the target never jumps. The model card gives an operating envelope of about 2 metres with the face at least 20 percent of the frame, so standing back falls back to the head point.
- Self-hosting: a small prebuild script in plain Node (no extra dependency) copies the WASM files from node_modules/@mediapipe/tasks-vision/wasm into web/public/wasm, which is gitignored. The EfficientDet-Lite0 model file is committed under web/public/models and credited in CREDITS.md with its licence (Apache 2.0, unverified). Report the real download sizes.
- Main thread first, at a capped rate. MediaPipe in a module Web Worker has a reported importScripts failure (google-ai-edge/mediapipe issue 5257, and whether current releases fix it is unverified). Move to a worker later only if inference visibly hurts the owl and there is time.
- Fallback: if MediaPipe is not producing person boxes by 14:15 on Thursday, switch to TensorFlow.js COCO-SSD (lite_mobilenet_v2).
- Inference rate: adaptive between 2 and 10 a second, keeping inference under about 35 percent of main thread time (measured ms times rate). The model runs only while the brain asks for it, plus one heartbeat inference every 2 seconds while asleep so a slow walker below the motion threshold is not missed. Face detection counts towards the measured cost.
- Motion gate: draw the video into a 64 by 48 canvas (2D context with willReadFrequently), convert to greyscale, difference against the previous frame, and compare with an adaptive threshold above a running noise floor, because night frames are noisy. It also reports the motion centroid (where the owl snaps to when stirring) and mean luminance (which drives pupil size).
- Tracker: smoothing is time based (exponential smoothing with a time constant), so it behaves the same at 2 or 10 updates a second. It aims at the head point and blends towards the eyes when a fresh face exists. The tracker owns presence. Present stays true until no detection has arrived for holdMs, the larger of 400 and twice the measured interval between the last two inferences, capped at 1200. Reason: the owl and the brain both need the same debounced presence, and with raw presence one missed frame flips the owl to lost and replays the first acquisition sway.
- State: Zustand. The UI subscribes to the store only. Per frame values such as the target position are read through transient subscriptions (store.subscribe) that feed the owl controller's animation loop, never React state.
- Routing: React Router with /, /watch, /sightings, /about, /pair.
- Storage: IndexedDB through idb.
- PWA and offline: vite-plugin-pwa in injectManifest mode with our own web/src/sw.ts, because Vite hashes asset names and a hand-written list would go stale. The precache covers only the app shell, the icons, the fonts and the sounds (mono MP3, kept small). The model and every MediaPipe WASM file are cached at runtime, CacheFirst, in their own cache, the first time Watch loads them, so a visitor who only reads Landing never downloads them. On first visit the page may never be controlled by the service worker, so sw.ts calls clients.claim() on activate and the model loader waits for navigator.serviceWorker.controller for at most 3 seconds, then loads anyway. Watch shows the one time download size on first load. On Start watching the app calls navigator.storage.persist() so the browser is less likely to evict the model (whether Chrome grants it to a site that is not installed is unverified). Navigation falls back to index.html so every route reloads offline. registerType prompt, with clientsClaim and a SKIP_WAITING message handler, and the service worker is disabled in dev. A waiting worker is applied with updateServiceWorker(true) only on navigation to a page other than Watch, never while watching, and the debug overlay shows "update waiting". sw.ts also handles push and notificationclick. Test: load, start watching once, switch to flight mode, reload, start watching. vite-plugin-pwa support for the current Vite major is unverified until the Block 3 install: check it then and report before choosing any workaround.
- Icons: generated once from the ZIZI mark SVG with @vite-pwa/assets-generator (192 and 512 PNG, a maskable 512 with safe padding, a 180 apple-touch-icon, and the SVG favicon). The PNGs are committed.
- Fonts are self-hosted through @fontsource, latin subsets only: Cormorant Garamond (400, 500 and 400 italic) for the owl's voice and headings, and Inter (400 and 500) for controls. Both are SIL OFL 1.1. No font or script CDNs.
- Build id: CF_PAGES_COMMIT_SHA when present (variable name unverified, check the Pages build log), otherwise "local" plus the build time. Shown in the debug overlay so the maintainer can see which build the phone is running.
- Hosting: Cloudflare Pages through Git integration, which the maintainer connects in the dashboard. Root directory web, build command npm run build, output directory dist. web/.node-version pins Node 24 to match the Pages build and the Lambda runtime (whether Pages reads it is unverified, check the build log). Local Node 26 is fine for development. Pages serves index.html for unknown paths when there is no top-level 404.html (unverified, check on first deploy), so do not add a catch-all rule to _redirects. Security headers go in web/public/_headers: a Content-Security-Policy (script-src needs 'wasm-unsafe-eval' for MediaPipe), Permissions-Policy camera=(self), Referrer-Policy and X-Content-Type-Options. The CSP starts as Content-Security-Policy-Report-Only and becomes enforcing in Block 3, once we have read the phone console. The connect-src directive is narrowed from the execute-api wildcard to the exact API host once it exists.
- Phone dev loop: Chrome remote debugging port forwarding (chrome://inspect, port 5173 to localhost:5173), so the phone opens http://localhost:5173 as a secure context. Block checkpoints use the Cloudflare Pages deploy.
- Environment: only VITE_API_BASE_URL and VITE_VAPID_PUBLIC_KEY reach the browser.

## Performance rules

- Real device: Nothing Phone 4a (mid range). Worst case low-end Android is covered by a cheap check only: at the end of each block, the maintainer runs desktop Chrome with DevTools CPU throttling at 6x and ?delegate=cpu (CPU throttling does not slow the GPU, so the GPU delegate would hide the cost). Expected: inference adapts down to about 2 to 3 a second and the owl stays smooth. No extra work beyond that today.
- The owl runs at 60 fps whatever speed the model runs at. It springs towards the latest target on every animation frame.
- Move the whole head with a CSS transform on an HTML wrapper (translate, rotate, scale) so the compositor does the work. Breathing is an additive transform on top of the spring output. Per frame SVG attribute changes are limited to a few nodes, such as pupil radius and the membrane.
- No animated SVG filters and no CSS blur on the owl.
- Camera picture: never shown while watching. The Watch background is near black with a small pre-made film grain tile moved with a stepped animation (never per frame canvas noise) and a radial gradient vignette. The video element keeps rendering in the app level layer and is hidden by opacity, never display none. The picture shows only in the aim view (a rounded frame) and the debug view.
- There is one owl and one animation loop. The loop pauses when the page is hidden and resumes without a jump. No per frame React state, and no layout reads inside the animation loop.

## Testing

- Approved exception: one Vitest file, web/src/core/brain/brain.test.ts. It covers dwell to capture, exactly one capture per pass, the cooldown, the verdict timeout, immediate queued and unconfirmed verdicts, the dismiss cooldown, stale verdicts ignored, and timers advancing on ticks while the model is off. The tracker hold is not tested. Run with npx vitest --run. No other tests.

## Backend in /backend (Friday, plus the Block 3 test push script)

- AWS SAM in us-east-1. API Gateway HTTP API with throttling. Lambda on nodejs24.x (Node.js 24 LTS, supported by AWS until April 2028, async handlers only), TypeScript bundled with esbuild, arm64.
- Amazon Rekognition DetectLabels, "Person" label, threshold 80 percent by default.
- One on demand DynamoDB table with TTL.
- API stage throttling at 5 requests a second with a burst of 10. No reserved concurrency on the Lambda, because new accounts may not allow it (unverified). Lambda timeout 10 seconds.
- web-push npm package. The VAPID private key lives in SSM Parameter Store as a SecureString that the maintainer creates. The Lambda reads it at cold start, and its ssm:GetParameter permission is scoped to that one parameter ARN. rekognition:DetectLabels does not support resource level permissions, so that one action needs Resource "*" (unverified, confirm on Friday).
- Test push (Block 3): backend/scripts/send-test-push.mjs reads the VAPID keys from backend/.env (gitignored) and the subscription from backend/scripts/subscription.local.json (gitignored). In debug mode the watcher logs its push subscription JSON to the console, so the maintainer can copy it from remote DevTools. It is never pasted into chat.

## Security model (Friday)

- First run: the watcher creates a random deviceId (128 bit) and deviceSecret (256 bit) with crypto.getRandomValues and keeps them in IndexedDB. The backend stores a SHA-256 hash of the secret the first time it sees the device, and every later watcher call must present both.
- Pairing codes: 128 bit random, base64url, carried only in the QR URL, single use, with the 10 minute expiry checked in code, because DynamoDB TTL deletes items lazily.
- Reject payloads over 500 KB, validate the deviceId format, and rate limit each device to 60 confirm calls an hour. CORS is limited to the app's origin. CORS does not stop scripts, which is why the secret and the rate limits exist. The API URL is public in the bundle and device ids are self issued, so per device limits alone do not bound cost. The global cap below does.
- Every confirm carries a client generated sightingId, and the backend is idempotent on it, so a retry never sends a second alert.
- Pushes are text only and stay under about 4 KB. The snapshot never leaves the watcher except for the confirm call.
- Global cost cap: a DynamoDB counter per UTC day. Rekognition runs only while that day's count is under 1,000. Over the cap, /v1/confirm returns verdict unconfirmed with reason capacity, and the watcher labels the sighting unconfirmed and still sounds its local alarm. New device registrations are capped at 100 a day.
- Push endpoints: accept a subscription only if its endpoint is https and its host is a known push service (fcm.googleapis.com, updates.push.services.mozilla.com, web.push.apple.com, or a host ending in .notify.windows.com). Delete a subscription when the push service answers 404 or 410.
- Input validation: sightingId is a UUID, capturedAt is within 24 hours of now, the image starts with the JPEG bytes FF D8 FF and is at most 500 KB, and the label is at most 40 characters.
- Logging: only sightingId, verdict, confidence and timings. Never images, secrets, pairing codes or subscription endpoints. Lambda log group retention 7 days.
- IAM, exactly: rekognition:DetectLabels on Resource "*"; dynamodb:GetItem, PutItem, UpdateItem, DeleteItem and Query on the one table (no Scan); ssm:GetParameter on the one parameter. Nothing else.
- Privacy: snapshots sent for confirmation are processed by Amazon Rekognition. AWS documents that its AI services may use and store customer content for service improvement unless the account opts out through an AWS Organizations AI services opt-out policy, and Amazon Rekognition is on the supported list (checked against the AWS Organizations documentation, not the full service terms). The README and the About page say so.

## Browser targets

Chrome on Android first, then desktop Chrome, then iOS Safari where possible.
