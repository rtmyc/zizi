# ZIZI tasks

Task numbers are block.task. The "Requirements" line refers to requirement.criterion numbers in requirements.md.

## Block 1, Thursday 12:45 to 15:00: scaffold, camera, vision and crude eyes

- [ ] 1.1 Scaffold /web
  - Vite, React, strict TypeScript, Tailwind, React Router with five placeholder routes, Zustand store skeleton, lucide-react, idb, Motion, i18n files, .env.example, web/public/_headers (CSP in report only mode), buildInfo, lint setup, .gitattributes, LICENSE, web/.node-version, scripts/check-public.mjs.
  - Record the real versions in tech.md.
  - Phone dev loop: Chrome remote debugging port forwarding (chrome://inspect, port 5173 to localhost:5173), so the phone opens http://localhost:5173 as a secure context. Block checkpoints use the Cloudflare Pages deploy, and the agent gives the maintainer the exact steps to connect Pages (the maintainer runs them).
  - _Requirements: 12.4, 16.2_

- [x] 1.2 Camera manager and raw feed on /watch
  - One stream, front camera by default with a switch between front and back, error states from the design table, every track released on restart, route change and unmount.
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 1.3 Motion gate and WASM copy script
  - 64 by 48 greyscale difference with an adaptive threshold, centroid and luminance.
  - copy-mediapipe-wasm.mjs in plain Node, run by npm scripts before dev and build, with the output gitignored.
  - _Requirements: 3.1_

- [x] 1.4 Person detector, adaptive rate, tracker, crude eyes and debug overlay
  - Main thread MediaPipe detector, GPU with CPU fallback, ?delegate=cpu and ?score=, adaptive 2 to 10 a second, 2 second heartbeat.
  - Tracker with held presence, crude eyes that follow the target, debug overlay with build id, delegate and score. Report the real model and WASM download sizes.
  - _Requirements: 3.2, 3.3, 3.4, 3.5, 5.2_

- [x] 1.5 Detection fixes, face refinement, front camera and aim view
  - CPU delegate by default with ?delegate=gpu, score 0.3, raw model answer in the debug panel, head point target.
  - Lazy BlazeFace face detector with an eye midpoint blended into the target, face box and gaze point in debug.
  - Front camera by default with a switch control, mirrored coordinates, no camera picture while watching, the aim view and the debug view.
  - Short resume notice in seconds, WASM copy skips unchanged files and the dev watcher ignores public/wasm.
  - _Requirements: 2.1, 3.2, 3.3, 3.4, 3.5, 5.1, 5.2_

Checkpoint: crude eyes follow a person on the Android phone over HTTPS, and at 6x CPU throttling with ?delegate=cpu the rate drops to about 2 to 3 a second without the page locking up.

## Block 2, Thursday 15:00 to 20:15: the owl, Watch and the brain

Night filming follows from 21:00 to 22:00.

- [x] 2.1 Owl SVG and controller, tuned against pointerSource
  - Spotted eagle-owl SVG, owlTokens.ts, owlController.ts with the hand written spring and one loop, OwlLayer, PageHeader perch, pointerSource, breathing, all seven states.
  - Sway only from idle drift or stirring, never when re-acquiring during the lost hold.
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 2.2 trackerSource, the attention source and the owl on Watch
  - Video to stage mapping with cover crop and mirror, cached and recomputed only on resize. attentionSource with the steadiness rules, tracker overlap matching, owlStateFromBrain.ts, captions and fading controls.
  - owlStateFromBrain.ts.
  - _Requirements: 4.1, 3.5_

- [ ] 2.3 Watch atmosphere, status line and controls
  - Near black background with the grain tile and vignette (the camera picture stays hidden), aria-live status line, mute, debug, aim, switch camera, stop.
  - Wake lock, pause on hidden, ensureLive on return, low light tip, one time download size as a loading state on first load.
  - _Requirements: 2.4, 2.5, 5.1, 5.5, 12.1_

- [ ] 2.4 Sound engine
  - Hoot, heartbeat and screech playback unlocked by a tap, mute, louder levels in demo mode.
  - Start CREDITS.md as each sound is added. The maintainer supplies the recordings.
  - _Requirements: 5.3, 5.4_

- [ ] 2.5 Event brain and brain.test.ts
  - Pure step function and state table, no grace of its own, lost time capped at 3000.
  - One Vitest file covering dwell to capture, exactly one capture per pass, cooldown, verdict timeout, immediate queued and unconfirmed verdicts, the dismiss cooldown, stale verdicts ignored, and timers advancing on ticks while the model is off. The tracker hold is not tested.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 2.6 Watch session, snapshot and local sightings
  - watchSession wiring, 250 ms tick, snapshot about 640 px wide at JPEG quality 0.7, sightings saved in IndexedDB, late verdicts update the record, immediate queued and unconfirmed verdicts.
  - _Requirements: 6.2, 6.3, 7.1, 7.2, 7.3, 7.4_

- [ ] 2.7 Local alarm, cooldown and demo mode
  - Screech and alarm owl state, cooldown, ?demo=1 timings and one tap debug overlay.
  - _Requirements: 5.3, 6.4, 11.1, 11.2_

Checkpoint: one walk past gives exactly one alarm and one saved sighting, npx vitest --run passes, the owl stays smooth while the model runs, and the 6x throttle check with ?delegate=cpu still passes.

## Block 3, Thursday 22:00 to Friday 02:00: pages, PWA and icons

- [ ] 3.1 Landing sequence with pointerSource
  - The landing sequence in design.md: Tap to listen, darkness, ambience and a distant hoot, the owl waking, drifting, then following the pointer, the text and both buttons, reduced motion fades.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [ ] 3.2 Sightings page with settings UI and pairing QR code
  - Sighting cards (including the confirmed, no phone paired card and received alerts), ?focus=, Confirm with AWS, delay, cooldown, clear data, QR code, the paired phone with unpair. API stubbed.
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 14.1_

- [ ] 3.3 About page
  - The perched owl in the header, folklore and flip, problem, layers, privacy, honest limits, sound credits, repo link.
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [ ] 3.4 Pair page UI
  - Every state, API stubbed, a short text list of iPhone steps, mark with slow bob on success.
  - _Requirements: 14.2, 14.3, 10.3_

- [ ] 3.5 PWA, offline and push plumbing
  - vite-plugin-pwa injectManifest, shell, icons, fonts and sounds precached, model and WASM cached at runtime, navigation fallback, registerType prompt with the update rule, navigator.storage.persist() on Start watching, clients.claim() on activate.
  - sw.ts push (saves received alerts) and notificationclick handlers, push subscription helper, debug logging of the subscription JSON, CSP switched from report only to enforcing after reading the phone console.
  - Check vite-plugin-pwa against the Vite major at install and report before choosing any workaround.
  - _Requirements: 12.1, 12.2, 12.3, 14.4, 5.2_

- [ ] 3.6 ZIZI mark, icons and reduced motion pass
  - One SVG source, icons generated from it (192 and 512 PNG, maskable 512, 180 apple-touch-icon, SVG favicon), fonts proposed and self-hosted, reduced motion rules on all pages.
  - _Requirements: 10.1, 10.2, 16.2, 16.3, 16.4_

- [ ] 3.7 Test push script
  - backend/package.json with web-push, backend/.env.example, backend/scripts/send-test-push.mjs reading backend/.env and subscription.local.json (both gitignored).
  - Exact PowerShell steps for the maintainer to generate the keys and copy the subscription from remote DevTools. Never pasted into chat.
  - _Requirements: 14.4_

- [ ] 3.8 Kiro hooks
  - Propose the hooks first, then add them under .kiro/hooks.
  - _Requirements: process only, no product requirement_

Checkpoint: all five screens work on the phone, after loading, starting watching once, flight mode and a reload ZIZI still watches, a test push sent from the laptop appears on the phone, and the 6x throttle check still passes.

## Block 4, Friday 02:00 to 12:00: AWS, push and release

- [ ] 4.1 SAM backend: confirm and device security
  - template.yaml, confirm handler with Rekognition, device secret hash, rate limit, size limit, idempotency, CORS.
  - Local checks only (sam build, sam validate --lint). The maintainer deploys.
  - _Requirements: 13.1, 13.4, 15.1, 15.2, 15.4_

- [ ] 4.2 SAM backend: pairing and push
  - Pairing codes, pairings (pairing again replaces the phone), phone get and delete, text only web-push with the VAPID key read from SSM.
  - _Requirements: 14.1, 14.4, 14.5, 15.3_

- [ ] 4.3 Web confirm client and basic offline queue
  - Device identity, api.ts, confirmQueue.ts retrying on the online event, on app start and on one backoff timer, local only mode.
  - _Requirements: 13.1, 13.2, 13.3_

- [ ] 4.4 Pairing end to end
  - QR code on Sightings, /pair subscribes and completes, unpair.
  - _Requirements: 14.1, 14.2, 14.3, 14.5_

- [ ] 4.5 Polish, README, CREDITS.md, usage log and final deploy
  - Design polish, README, CREDITS.md and docs/kiro-usage.md final. The maintainer runs the final deploy.
  - _Requirements: process only, no product requirement_

Checkpoint: walk past the watcher and the paired Android phone shows the alert.
