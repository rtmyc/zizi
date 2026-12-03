---
inclusion: always
---

# ZIZI structure

## Repository layout

```
.kiro/steering/        steering files
.kiro/specs/zizi/      requirements.md, design.md, tasks.md
.kiro/hooks/           Kiro hooks
web/                   the PWA (also .node-version, .env.example, index.html, vite.config.ts, .oxlintrc.json)
  public/              _headers, icons/, models/, sounds/, textures/, wasm/ (copied at build, gitignored)
  scripts/             copy-mediapipe-wasm.mjs (run by predev and prebuild)
  src/
    main.tsx, App.tsx, routes.tsx, sw.ts
    pages/             Landing.tsx, Watch.tsx, Sightings.tsx, About.tsx, Pair.tsx
    components/owl/    Owl.tsx (SVG), OwlLayer.tsx (the one app level owl), owlController.ts (one loop, the hand written spring), owlParts.ts, owlTokens.ts, owlStateFromBrain.ts
    components/owl/sources/  pointerSource.ts, trackerSource.ts, attentionSource.ts, stageMapping.ts, sourceTypes.ts
    components/brand/  OwlMark.tsx (also exported as the SVG used for icons)
    components/layout/ PageHeader.tsx (owl perch slot, title, navigation, Watching indicator)
    components/ui/     shared presentational components, usePrefersReducedMotion.ts
    components/watch/  WatchLayer.tsx (app level video), WatchingIndicator.tsx, ResumeNoticeRegion.tsx, OwlCaption.tsx, captionEngine.ts, useFadingControls.ts, DebugOverlay.tsx
    core/              framework free modules, no React imports
      camera/          cameraManager.ts, cameraTypes.ts
      vision/          motionGate.ts, personDetector.ts, faceDetector.ts, mediapipe.ts, tracker.ts, visionLoop.ts, visionTypes.ts
      brain/           brain.ts (pure), brainTypes.ts, brain.test.ts
      session/         watchSession.ts (wires the modules together, owns the background release)
      sound/           soundEngine.ts
      storage/         db.ts
      net/             api.ts, confirmQueue.ts (Friday)
      push/            push.ts
      device/          identity.ts (Friday)
    store/             zizi.ts (Zustand)
    config/            env.ts, settings.ts, demo.ts, buildInfo.ts
    i18n/              en.json, sn.json, nd.json, t.ts, format.ts
    styles/            index.css
backend/               package.json, .env.example (placeholders; .env is gitignored)
  scripts/             send-test-push.mjs (Block 3), subscription.local.json (gitignored)
  template.yaml, src/handlers/, src/lib/   SAM app (Friday)
scripts/               check-public.mjs (repo hygiene check), terms.local.json (gitignored)
private/               gitignored working notes, never committed
docs/kiro-usage.md
README.md, CREDITS.md, LICENSE, .gitattributes, .gitignore
```

## Boundaries

- Pages and components read state from the store and call store actions. They never import from core except types.
- watchSession is the only place that wires camera, vision, tracker, brain, sound, storage and network together. Store actions start and stop it, and it writes results into the store through a narrow interface.
- brain.ts is a pure function with time passed in. No browser APIs, no Date.now(), no randomness.
- The owl controller knows nothing about cameras or pointers. It takes a target source. trackerSource adapts the store's tracker output; pointerSource adapts pointer events.
- Only core/camera calls getUserMedia. Only core/net calls the API. Only core/storage touches IndexedDB. The one exception is sw.ts, which imports core/storage to save received alerts.
- The tracker owns presence (the held present flag). The brain and the owl both read it and add no debounce of their own.
- Vision modules work in video space, normalised 0 to 1, origin top left. The owl works in stage space, the viewport normalised 0 to 1. trackerSource converts video space to stage space, allowing for the object-fit cover crop and the front camera mirror.

## Conventions

- Components in PascalCase .tsx, modules in camelCase .ts, named exports only, and the @/ alias points at web/src.
- Each module owns its types and exports a small typed interface.
- All user facing strings live in web/src/i18n/en.json behind a small typed t() helper. sn.json and nd.json mirror the keys with "TODO" values.
- Every step appends a dated entry to docs/kiro-usage.md: date and time, the step, which Kiro features were used (spec task, steering, hook, MCP), and what changed.
