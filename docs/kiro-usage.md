# How ZIZI was built with Kiro

This log records every build step: when it happened, which Kiro features were used (spec task, steering, hook, MCP) and what changed.

## Step 0: steering files and a lean spec

- Date and time: Thursday 3 December 2026, 11:37 to 11:51.
- Kiro features used: steering (four files, all with inclusion: always), spec (requirements, design and tasks). No hooks and no MCP yet.
- What changed: wrote .kiro/steering/house-rules.md, product.md, tech.md and structure.md, and .kiro/specs/zizi/requirements.md, design.md and tasks.md. Added .gitignore and this log. Documentation only.

## Step 0b: steering and spec revisions

- Date and time: Thursday 3 December 2026, 12:33.
- Kiro features used: steering (all four files updated), spec (requirements, design and tasks updated to match). No hooks and no MCP yet.
- What changed: the tracker now owns presence and the brain has no grace of its own. The owl head uses a hand written spring. The precache covers the shell only, with the model and WASM cached at runtime. Service worker updates use a prompt. Added received alerts, the confirmed status, the ?score= override, the Windows script rule and the test push script plan.

## Step 1: repository hygiene and the web scaffold

- Date and time: Thursday 3 December 2026, 13:00.
- Kiro features used: steering (house rules 15 to 17, structure and tech updated), spec (tasks re-timed and cuts applied to requirements, design and tasks).
- What changed: added scripts/check-public.mjs, a repo hygiene check that is a per step check from now on. Moved the S3 snapshot, multiple paired phones, the camera switch button and the iPhone step visuals to the roadmap. Scaffolded web with Vite 8, React 19, strict TypeScript 7, Tailwind 4, React Router, Zustand, oxlint and five placeholder routes. Added typed config modules, English strings with Shona and Ndebele placeholders, the store skeleton and a report only CSP in web/public/_headers.

## Step 2: camera manager and raw feed

- Date and time: Thursday 3 December 2026, 13:45.
- Kiro features used: spec task 1.2 (requirements 2.1 to 2.3, design sections 2 and 10), steering (house rules 15 and 16).
- What changed: added core/camera/cameraManager.ts with a single stream, race safe start and stop, the camera error table and a retry with default constraints. Added core/session/watchSession.ts for the camera and visibility handling, store actions to start and stop it, a shared Button component, English strings for every camera error with Shona and Ndebele placeholders, and a Watch page with start, retry and stop.
## Step 3: watching across pages, camera release and vision

- Date and time: Thursday 3 December 2026, 16:04.
- Kiro features used: spec tasks 1.3 and 1.4 (requirements 2.2, 2.4, 3.1 to 3.5 and 5.2, design sections 1 to 3), steering (house rules 15 to 17, tech and structure updated).
- What changed: moved the video element into an app level layer so the camera and vision keep running across routes, with a Watching indicator and Stop on other pages. Added a background release after 10 seconds hidden, an automatic restart with a polite notice, and the matching documentation. Added the motion gate, person detector, tracker and vision loop, a stage mapping and tracker source, crude eyes and a debug overlay on Watch, the WASM copy script, the EfficientDet-Lite0 model and CREDITS.md.

## Step 3b: detection fixes, front camera, face targeting and security documentation

- Date and time: Thursday 3 December 2026, 17:25.
- Kiro features used: spec (new task 1.5, requirements 2.1, 3.2 to 3.5, 5.1, 5.2, 9.3 and 15.2 to 15.5, design sections 1 to 3 and 9), steering (house rules 18 and 19, tech, product and structure updated).
- What changed: the CPU delegate is now the default with ?delegate=gpu opt in, the score threshold is 0.3, and the debug panel shows the raw model answer. The tracker aims at the head, and a lazily loaded face detector refines it to the eye midpoint. The front camera is the default with a switch control, and the camera picture is hidden while watching except in the aim view and the debug view. The resume notice reads in seconds for short gaps, the WASM copy skips unchanged files and the dev watcher ignores them. Documented the global cost cap, validation, IAM and privacy notes, and extended the public check for ARNs, deployment config and stray images.

## Step 4: design language, the owl and its attention

- Date and time: Thursday 3 December 2026, 19:06.
- Kiro features used: spec tasks 2.1 and 2.2 (requirements 1.1 to 1.5, 4.1 to 4.5, 5.3, 5.5 and 9.1, design section 5), steering (product design language, tech animation decision, structure updated).
- What changed: added the design language to product.md and the landing sequence, perch, attention and steadiness rules to design.md. Built the spotted eagle-owl SVG, its controller with one animation loop and hand written spring, the app level owl layer with hero and perch placements, a shared page header, the pointer and attention sources, and tracker matching by overlap. Added the owl caption line, fading Watch controls, a debug control to force owl states, and self-hosted Cormorant Garamond and Inter. Removed the crude eyes.
