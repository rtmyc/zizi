import type { AttentionSource, GazeTarget, TargetSource } from '@/components/owl/sources/sourceTypes';

export interface AttentionOptions {
  person: TargetSource | null;
  pointer: TargetSource;
  isWatching: () => boolean;
  personPriority: () => boolean;
  pointerOnly: boolean;
}

interface Point {
  x: number;
  y: number;
}

const pointerActiveMs = 1500;
const pointerHoldMs = 2000;
const blendMs = 1200;
const deadZone = 0.03;
const smoothTauMs = 200;
const jumpDistance = 0.25;
const jumpConfirmDistance = 0.12;
const motionMinLevel = 0.025;
const motionSamplesNeeded = 2;
const motionFreezeMs = 1500;
const motionQuietMs = 500;
const motionSmoothTauMs = 150;
const maxTickMs = 100;

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function ease(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function createAttentionSource(options: AttentionOptions): AttentionSource {
  const listeners = new Set<(target: GazeTarget) => void>();
  let detach: (() => void) | null = null;

  let personRaw: GazeTarget | null = null;
  let personAccepted: Point | null = null;
  let personSmooth: Point = { x: 0.5, y: 0.5 };
  let pendingJump: Point | null = null;

  let pointerRaw: GazeTarget | null = null;
  let lastPointerActiveAt = Number.NEGATIVE_INFINITY;

  let lastTrustedAt = Number.NEGATIVE_INFINITY;
  let trustedCount = 0;
  let motionSmooth: Point = { x: 0.5, y: 0.5 };
  let burstOpen = false;
  let lastSnapAt = Number.NEGATIVE_INFINITY;
  let snapTarget: Point = { x: 0.5, y: 0.5 };

  let outPoint: Point = { x: 0.5, y: 0.5 };
  let outKind: 'person' | 'pointer' | 'motion' = 'person';
  let blendFrom: Point | null = null;
  let blendStart = 0;
  let lastTickAt: number | null = null;

  function onPerson(gaze: GazeTarget): void {
    const wasPresent = personRaw?.present === true;
    personRaw = gaze;
    if (!gaze.present) return;
    const point = { x: gaze.x, y: gaze.y };
    if (!wasPresent || !personAccepted) {
      personAccepted = point;
      personSmooth = point;
      pendingJump = null;
      return;
    }
    const moved = distance(point, personAccepted);
    if (moved < deadZone) return;
    if (moved > jumpDistance) {
      if (pendingJump && distance(point, pendingJump) < jumpConfirmDistance) {
        personAccepted = point;
        pendingJump = null;
      } else {
        pendingJump = point;
      }
      return;
    }
    personAccepted = point;
    pendingJump = null;
  }

  function onMotion(gaze: GazeTarget, now: number): void {
    const trusted = gaze.present && (gaze.level ?? 0) >= motionMinLevel;
    if (!trusted) return;
    const point = { x: gaze.x, y: gaze.y };
    motionSmooth = trustedCount === 0 ? point : {
      x: motionSmooth.x + (point.x - motionSmooth.x) * (1 - Math.exp(-100 / motionSmoothTauMs)),
      y: motionSmooth.y + (point.y - motionSmooth.y) * (1 - Math.exp(-100 / motionSmoothTauMs)),
    };
    trustedCount += 1;
    lastTrustedAt = now;
  }

  function onPointer(gaze: GazeTarget): void {
    pointerRaw = gaze;
  }

  function attach(): void {
    const unsubscribers: (() => void)[] = [];
    unsubscribers.push(options.pointer.subscribe(onPointer));
    if (options.person && !options.pointerOnly) {
      unsubscribers.push(
        options.person.subscribe((gaze) => {
          if (gaze.kind === 'motion') onMotion(gaze, performance.now());
          else onPerson(gaze);
        }),
      );
    }
    detach = () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  }

  function tick(now: number): void {
    if (listeners.size === 0) return;
    const dt = lastTickAt === null ? 16 : Math.min(maxTickMs, Math.max(0, now - lastTickAt));
    lastTickAt = now;

    if (personAccepted) {
      const alpha = 1 - Math.exp(-dt / smoothTauMs);
      personSmooth = {
        x: personSmooth.x + (personAccepted.x - personSmooth.x) * alpha,
        y: personSmooth.y + (personAccepted.y - personSmooth.y) * alpha,
      };
    }

    const watching = options.isWatching() && !options.pointerOnly;
    const personPresent = watching && personRaw?.present === true;

    if (now - lastTrustedAt > motionQuietMs) {
      burstOpen = false;
      trustedCount = 0;
    }
    if (watching && !personPresent && !burstOpen && trustedCount >= motionSamplesNeeded && now - lastSnapAt >= motionFreezeMs) {
      snapTarget = motionSmooth;
      lastSnapAt = now;
      burstOpen = true;
    }

    const pointerFresh =
      pointerRaw !== null && pointerRaw.present && now - pointerRaw.at < pointerActiveMs && !options.personPriority();
    if (pointerFresh) lastPointerActiveAt = now;

    let target: GazeTarget;
    if (pointerFresh && pointerRaw) {
      outPoint = { x: pointerRaw.x, y: pointerRaw.y };
      outKind = 'pointer';
      blendFrom = null;
      target = { ...outPoint, present: true, at: now, kind: 'pointer' };
    } else if (personPresent && personRaw) {
      if (outKind === 'pointer') {
        blendFrom = outPoint;
        blendStart = now;
      }
      outKind = 'person';
      if (blendFrom) {
        const t = ease((now - blendStart) / blendMs);
        outPoint = {
          x: blendFrom.x + (personSmooth.x - blendFrom.x) * t,
          y: blendFrom.y + (personSmooth.y - blendFrom.y) * t,
        };
        if (t >= 1) blendFrom = null;
      } else {
        outPoint = personSmooth;
      }
      target = { ...outPoint, present: true, at: now, kind: 'person', aim: personRaw.aim };
      if (personRaw.light !== undefined) target.light = personRaw.light;
    } else if (pointerRaw && now - lastPointerActiveAt < pointerHoldMs) {
      outPoint = { x: pointerRaw.x, y: pointerRaw.y };
      outKind = 'pointer';
      target = { ...outPoint, present: true, at: now, kind: 'pointer' };
    } else if (now - lastSnapAt < motionFreezeMs) {
      outPoint = snapTarget;
      outKind = 'motion';
      target = { ...outPoint, present: true, at: lastSnapAt, kind: 'motion' };
    } else {
      if (outKind === 'person' && personAccepted && personRaw) outPoint = personSmooth;
      outKind = 'person';
      target = { ...outPoint, present: false, at: now, kind: 'person' };
      if (personRaw?.light !== undefined) target.light = personRaw.light;
    }

    for (const listener of listeners) listener(target);
  }

  function subscribe(listener: (target: GazeTarget) => void): () => void {
    listeners.add(listener);
    if (listeners.size === 1) attach();
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        detach?.();
        detach = null;
      }
    };
  }

  return { subscribe, tick };
}
