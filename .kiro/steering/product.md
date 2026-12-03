---
inclusion: always
---

# ZIZI product

## What ZIZI is

- Tagline: "When the zizi calls, you're ready."
- ZIZI turns any old phone or laptop into a night watcher. You open a web page and point the camera at a gate, kraal, field or doorway. When a person comes into view, a pair of owl eyes on screen locks onto them and follows them as they move. When a sighting is confirmed, ZIZI sends an alert to the owner's own phone.
- Problem: stock theft and cattle rustling, break-ins, and human and wildlife conflict near Hwange, Binga and Kariba. Most families cannot afford security systems, but almost everyone has an old phone in a drawer.
- Constraints: data is expensive, networks are weak, power cuts are common, and phones are often low-end Android. ZIZI must be low data, offline tolerant and light.
- Hackathon fit: the Frankenstein category rewards stitching together technologies never meant to work together. Here that is an old phone camera, in-browser computer vision, an offline queue, Amazon Rekognition and Web Push. Judging covers impact, technical implementation (including use of Kiro specs, steering, hooks and MCP), design, innovation and presentation. The interface must be strong enough to win on design.

## Priorities, in order

1. It must work reliably. Reliability beats features.
2. It must be scary and beautiful. The owl is the hero of the demo.
3. It must be honest and useful.
4. Exactly four pages plus a pairing screen.

## Pages

1. Landing (/): the sequence in the design language below. A black screen, "Tap to listen.", then darkness, a distant hoot and the owl waking. Once awake, the owl follows the mouse cursor, or the touch point while a finger is down. Text: "Zizi is watching." Buttons: Start watching, What is Zizi?
2. Watch (/watch): a near black screen with the owl following whoever moves. The camera picture is not shown, except in the aim view (a rounded preview right after the camera starts, so the owner can point the camera) and the debug view. Status line: asleep, stirring, watching, confirming, seen or queued. Controls: switch camera, mute, debug, aim, stop. The front camera is the default, so the screen faces the people being watched and they see the owl.
3. Sightings (/sightings): each sighting with snapshot, time, label, confidence and status (alerted, confirmed, queued, dismissed, unconfirmed). A confirmed sighting with no paired phone says "Confirmed. No phone paired yet." with a link to pairing. On an owner phone, Sightings lists the alerts it received. Settings live here: pair a phone (QR code), the paired phone with unpair (pairing again replaces it), Confirm with AWS, confirmation delay, cooldown, clear data.
4. What is Zizi (/about): the owl perched small in the header, then the folklore and the flip, the problem in Zimbabwe, how it works (the layers, simply illustrated), privacy, honest limits, sound credits, a link to the repo.
5. Pairing (/pair): reached from the QR code. It explains what will happen, asks for notification permission only after the owner taps Allow, and handles success and every error. Success shows the ZIZI mark with a slow bob. On iPhone, push needs ZIZI added to the home screen on iOS 16.4 or later, so it shows a short list of text steps there.

Demo mode (?demo=1): louder sounds, a one tap debug overlay, about a 0.8 second confirmation and a 15 second cooldown, so the full flow fits in under 60 seconds.

## Culture and story

- "Zizi" is the Shona word for owl. Ndebele: "isikhova". The maintainer is the authority on both languages.
- Across Zimbabwe, an owl hooting near a home at night is widely taken as a bad omen, a sign that something is near or that misfortune is coming. Owls are often feared, chased away, and sometimes killed or poisoned.
- The flip: ZIZI turns the omen into a guardian. The owl no longer brings the bad news. It warns you before it arrives.
- The real ally: barn owls live almost entirely on rodents and protect farms. Source for the About page: Sebele, Mundy, Fritz and Guerbois (2022), "Perceptions on Barn Owls and Their Use in Rodent Control: A Case Study of Hwange District", Tropical Conservation Science 15. At least 12 owl species live in Zimbabwe (unverified, to be confirmed by the maintainer). Mention this lightly: the owl has always been on our side.
- Pel's fishing owl, along the Zambezi near Kariba, is roadmap colour only.
- Tone: quiet, watchful, protective. Scary means tension, darkness and the feeling of being watched, never horror for its own sake. The cultural rules are in house-rules.md.

## Design language: eyes in the dark

- The eyes are the hero. There is one owl for the whole app. On Landing and Watch it is large and centred. On Sightings, About and Pair it perches small in the page header, still alive and still looking at you.
- Darkness first. The owl is revealed, not drawn on. The yellow eyes are the brightest thing on screen. The pale facial disc is faint (about 15 to 25 percent visible), grows clearer on lock and is clearest in alarm. The ear tufts are dark shapes you barely make out.
- A detector, not a mirror. The camera is the owl's sight and is never shown while watching, except in the aim view and the debug view.
- Stillness, then sudden movement. Most of the time almost nothing moves. The owl holds dead still until something really moves, then turns deliberately. It never flits. No bouncy UI animation.
- The owl speaks. A short caption in the owl's voice says what it sees, in the first person, quietly: "Quiet." "Something moved." "I see you." "To the left." "Closer." "Hold still." "I've told them." "Gone. I'm still watching." The plain status word stays small beside it. Captions are announced politely to screen readers. The voice is watchful and protective.
- Type: Cormorant Garamond (the owl's voice and headings) and Inter (controls), both self-hosted with @fontsource and credited in CREDITS.md.
- Colour: owl yellow only for the eyes and primary actions, pale disc grey for text, night green only in the aim and debug views. Near black everywhere else.
- Controls on Watch are quiet: they show on tap or pointer movement and fade after about 4 seconds of stillness.
- Sound (after a tap only): a low night ambience bed, a distant hoot now and then, a low heartbeat when locked, a screech on alarm. Silence is part of the design: the ambience drops away just before a lock on.
- Landing sequence: a black screen with one faint line "Tap to listen." and a small "Continue without sound" option. After the tap, a few seconds of darkness as the ambience fades in, a distant hoot, then silence. The eyes open slowly, the membrane sweeps once, the faint face appears and the pupils settle. The owl drifts, searching, then locks onto the pointer or finger and follows. "Zizi is watching." fades in with Start watching and What is Zizi? On touch screens with no pointer, after drifting it turns to face straight out and holds, as if meeting the visitor's eyes. Reduced motion shortens it to fades.

## The owl

- Species: spotted eagle-owl. Yellow irises with black pupils, which read well on black. Dark lid rims, a pale grey finely barred facial disc with a dark rim, a small dark hooked beak, and feathered ear tufts. Its soft hoot is the one heard around homesteads and tied to the omen. All colours are defined once as CSS variables in styles/index.css. owlTokens.ts holds the owl's non-colour numbers and references those variables.
- Behaviour, taken from real owls:
  - Owls cannot move their eyes in their sockets, so the pupils never move inside the eyes. The whole face glides towards the target and rotates and tilts as if the head is turning. Rotation and tilt come from the horizontal offset and the speed.
  - When it first spots someone, it sways slowly side to side, then locks on.
  - A translucent, misty third eyelid sweeps diagonally across the eye now and then, in place of a blink.
  - The pupils dilate in the dark and swell further when it locks on.
  - It holds a long frozen stillness of the head, then snaps its head towards movement.
  - When the target leaves, it keeps staring at the spot where the person vanished for a few seconds, then drifts.
  - While nothing is detected, the face breathes with a slow, subtle rise and fall. When it stirs or locks on, it holds its breath.
- One owl and one controller drive the whole app. It follows an attention source that combines the camera tracker (Watch only) and the pointer, with the pointer winning while it moves.
- States: sleeping, waking, idle drift, stirring, locked, alarm, lost.
- Atmosphere: near black. The camera picture is never shown while watching, so ZIZI is a watcher and not a mirror. The Watch screen is darkness with animated film grain and a vignette, and eyes that follow you. No bounding boxes by default. A debug toggle shows the feed with boxes, the face box, the gaze point, state, FPS, inference time, delegate, score threshold, the raw model answer and build id.
- Sound: a low night ambience bed, an occasional distant spotted eagle-owl hoot when idle, a low heartbeat when locked, a barn owl screech on every alarm the watcher raises (confirmed, queued or unconfirmed), never on dismissed. The ambience drops away just before a lock on. The maintainer sources the recordings, CC0 or CC BY only. Mute toggle. Sound only plays after a tap.

## The ZIZI mark

- A flat, front-on spotted eagle-owl head in pale grey on near black: a two-lobed facial disc, two round yellow eyes with black pupils, a small dark hooked beak between them, and two feathered ear tufts angled outwards. It must read clearly as an owl, not a cat, and stay legible at 16 px.
- Used as the logo, the favicon, the PWA icons and on the pairing success screen. Static everywhere except pairing success, where it bobs slowly like the breathing owl.

## Privacy and honesty

- No video ever leaves the device. Only single snapshots of events do.
- Snapshots sent for confirmation are processed by Amazon Rekognition. AWS documents that its AI services may use and store customer content for service improvement unless the account opts out through an AWS Organizations AI services opt-out policy. Amazon Rekognition is on the supported list.
- "Confirm with AWS" is a setting, on by default. Off means everything runs locally, nothing is sent, and alarms are clearly labelled unconfirmed.
- After the first time someone starts watching, ZIZI watches with no network. If the network is down, the watcher still sounds its local alarm, labelled unconfirmed and queued, and the confirm waits in a queue.
- Honest limits for v1:
  - It detects people only.
  - It needs some light, because a phone camera sees very little in total darkness.
  - The screen must stay on and the phone should stay plugged in.
  - ZIZI keeps watching while you move between its pages, but pauses when the browser is in the background, because browsers and phones block background camera use.
  - People far from the camera look small to the model, so it works best at short range (the real range is measured during testing, unverified).
  - The first time someone starts watching, ZIZI downloads the model and its runtime once (Watch and the About page state the real size).
  - A confirmed alert needs a network, otherwise it waits in the queue.

## Roadmap (never build in v1)

- SMS through SNS, Bedrock phrasing, WhatsApp, watch zones, a night only schedule, battery adaptation, wildlife and predator detection, full Shona and Ndebele text.
- The snapshot inside the push. Pushes are text only, and the snapshot stays on the watcher.
- Managing several paired phones. Pairing again replaces the phone.
- Step by step visuals for iPhone pairing. A short text list is used instead.

## Core and cut order

Offline queue retry polish is cut first, keeping a basic queue that retries on the online event, on app start and on one backoff timer. Never cut the owl, the landing sequence, the Rekognition confirm, push to one Android phone, camera error handling, or the cooldown.