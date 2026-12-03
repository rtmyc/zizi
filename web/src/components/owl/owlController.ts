import type { OwlParts } from '@/components/owl/owlParts';
import { owlGeometry, owlTokens } from '@/components/owl/owlTokens';
import type { AttentionSource, GazeTarget } from '@/components/owl/sources/sourceTypes';

export type OwlState = 'sleeping' | 'waking' | 'idleDrift' | 'stirring' | 'locked' | 'lost' | 'alarm';
export type OwlDirective = 'sleeping' | 'waking' | 'idle' | 'stirring' | 'alarm';

export interface OwlPlacement {
  cx: number;
  cy: number;
  width: number;
}

export interface OwlControllerOptions {
  parts: OwlParts;
  source: AttentionSource;
  reducedMotion: boolean;
  onState?: (state: OwlState) => void;
}

export interface OwlController {
  setDirective(directive: OwlDirective): void;
  setPlacement(placement: OwlPlacement): void;
  setReducedMotion(reduced: boolean): void;
  setIdleForward(forward: boolean): void;
  force(state: OwlState | null): void;
  getState(): OwlState;
  start(): void;
  dispose(): void;
}

interface Spring {
  value: number;
  velocity: number;
}

const { timing, springs, pupil: pupilTokens, lid: lidTokens, disc: discTokens, look, roll: rollTokens, tufts, breathing } = owlTokens;
const maxSubstep = 1 / 120;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function ease(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function approach(value: number, goal: number, dt: number, tau: number): number {
  return value + (goal - value) * (1 - Math.exp(-dt / tau));
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function stepSpring(spring: Spring, goal: number, stiffness: number, dt: number): void {
  const damping = 2 * Math.sqrt(stiffness);
  const steps = Math.max(1, Math.ceil(dt / maxSubstep));
  const h = dt / steps;
  for (let i = 0; i < steps; i += 1) {
    spring.velocity += (stiffness * (goal - spring.value) - damping * spring.velocity) * h;
    spring.value += spring.velocity * h;
  }
}

const styleCache = new WeakMap<Element, Map<string, string>>();

function writeStyle(element: SVGElement | HTMLElement, property: 'transform' | 'opacity', value: string): void {
  let cached = styleCache.get(element);
  if (!cached) {
    cached = new Map();
    styleCache.set(element, cached);
  }
  if (cached.get(property) === value) return;
  cached.set(property, value);
  element.style.setProperty(property, value);
}

function writeRadius(element: SVGCircleElement, radius: number): void {
  const text = radius.toFixed(2);
  let cached = styleCache.get(element);
  if (!cached) {
    cached = new Map();
    styleCache.set(element, cached);
  }
  if (cached.get('r') === text) return;
  cached.set('r', text);
  element.setAttribute('r', text);
}

export function createOwlController(options: OwlControllerOptions): OwlController {
  const { parts, source } = options;

  let reduced = options.reducedMotion;
  let directive: OwlDirective = 'idle';
  let state: OwlState = 'idleDrift';
  let forced: OwlState | null = null;
  let target: GazeTarget | null = null;
  let placement: OwlPlacement = { cx: 0.5, cy: 0.44, width: 400 };
  let idleForward = false;

  const lookX: Spring = { value: 0, velocity: 0 };
  const lookY: Spring = { value: 0, velocity: 0 };
  const roll: Spring = { value: 0, velocity: 0 };
  let goalX = 0;
  let goalY = 0;

  let wakeStartedAt: number | null = null;
  let wakeSweepDone = false;
  let lostAt = 0;
  let swayStart: number | null = null;
  let wanderAt = 0;
  let lastMotionAt = -1;
  let nextMembraneAt = 0;
  let membraneStart: number | null = null;

  let lid = 0;
  let disc: number = discTokens.sleeping;
  let pupil: number = pupilTokens.dark;
  let breathAmplitude = 0;
  let tuftLift = 0;
  let lean = 1;

  let raf: number | null = null;
  let lastFrameAt: number | null = null;
  let unsubscribe: (() => void) | null = null;

  parts.tuftLeft.style.transformOrigin = `${owlGeometry.tuftOriginLeft.x}px ${owlGeometry.tuftOriginLeft.y}px`;
  parts.tuftRight.style.transformOrigin = `${owlGeometry.tuftOriginLeft.x}px ${owlGeometry.tuftOriginLeft.y}px`;
  parts.head.style.willChange = 'transform';

  function setState(next: OwlState, now: number): void {
    if (next === state) return;
    const previous = state;
    state = next;
    if (next === 'locked' && (previous === 'idleDrift' || previous === 'stirring') && !reduced) swayStart = now;
    if (next === 'idleDrift') {
      wanderAt = now + randomBetween(timing.holdMinSeconds, timing.holdMaxSeconds) * 1000;
      if (nextMembraneAt < now) nextMembraneAt = now + randomBetween(timing.membraneMinSeconds, timing.membraneMaxSeconds) * 1000;
    }
    options.onState?.(next);
  }

  function resolveState(now: number): OwlState {
    if (forced) return forced;
    if (directive === 'sleeping') return 'sleeping';
    if (directive === 'waking') {
      if (wakeStartedAt === null) {
        wakeStartedAt = now;
        wakeSweepDone = false;
      }
      if (now - wakeStartedAt < timing.wakingMs) return 'waking';
      directive = 'idle';
      wakeStartedAt = null;
    }
    if (directive === 'alarm') return 'alarm';

    const lockable = target !== null && target.present && target.kind !== 'motion';
    if (lockable) return 'locked';
    if (state === 'locked') {
      lostAt = now;
      return 'lost';
    }
    if (state === 'lost' && now - lostAt < timing.lostMs) return 'lost';
    if (directive === 'stirring') return 'stirring';
    return 'idleDrift';
  }

  function toLook(gaze: GazeTarget): { x: number; y: number } {
    return {
      x: clamp((gaze.x - placement.cx) / 0.5, -1, 1),
      y: clamp((gaze.y - placement.cy) / 0.5, -1, 1),
    };
  }

  function updateGoal(now: number): void {
    switch (state) {
      case 'locked':
      case 'alarm': {
        if (target && target.present && target.kind !== 'motion') {
          const next = toLook(target);
          goalX = next.x;
          goalY = next.y;
        }
        break;
      }
      case 'stirring': {
        if (target && target.kind === 'motion' && target.present && target.at !== lastMotionAt) {
          lastMotionAt = target.at;
          const next = toLook(target);
          goalX = next.x;
          goalY = next.y;
        }
        break;
      }
      case 'idleDrift': {
        if (reduced || idleForward) {
          goalX = 0;
          goalY = 0;
        } else if (now >= wanderAt) {
          goalX = randomBetween(-0.45, 0.45);
          goalY = randomBetween(-0.18, 0.18);
          wanderAt = now + randomBetween(timing.holdMinSeconds, timing.holdMaxSeconds) * 1000;
        }
        break;
      }
      case 'sleeping':
      case 'waking': {
        goalX = 0;
        goalY = 0.05;
        break;
      }
      case 'lost':
        break;
    }
  }

  function stiffnessFor(): number {
    let value: number = springs.idle;
    if (state === 'locked') value = target?.kind === 'pointer' ? springs.glance : springs.locked;
    else if (state === 'stirring') value = springs.stir;
    else if (state === 'lost') value = springs.lost;
    else if (state === 'alarm') value = springs.alarm;
    return reduced ? value * springs.reducedFactor : value;
  }

  function lidGoal(now: number): number {
    switch (state) {
      case 'sleeping':
        return 0;
      case 'waking': {
        const progress = wakeStartedAt === null ? 0 : (now - wakeStartedAt) / timing.wakingMs;
        return ease(progress) * lidTokens.awake;
      }
      case 'alarm':
        return lidTokens.wide;
      case 'locked':
      case 'stirring':
        return lidTokens.awake;
      case 'lost':
        return lidTokens.lost;
      case 'idleDrift':
        return lidTokens.relaxed;
    }
  }

  function discGoal(now: number): number {
    switch (state) {
      case 'sleeping':
        return discTokens.sleeping;
      case 'waking': {
        const progress = wakeStartedAt === null ? 0 : (now - wakeStartedAt) / timing.wakingMs;
        return lerp(discTokens.sleeping, discTokens.idle, ease(progress));
      }
      case 'alarm':
        return discTokens.alarm;
      case 'locked':
        return discTokens.locked;
      case 'stirring':
        return discTokens.stirring;
      case 'lost':
        return lerp(discTokens.locked, discTokens.idle, 0.5);
      case 'idleDrift':
        return discTokens.idle;
    }
  }

  function pupilGoal(now: number): number {
    const light = target?.light;
    const base = light === undefined ? pupilTokens.dark : lerp(34, 14, clamp(light / 0.5, 0, 1));
    switch (state) {
      case 'alarm':
        return pupilTokens.alarm;
      case 'locked':
        return Math.min(pupilTokens.max, base + pupilTokens.lockBonus);
      case 'waking': {
        const progress = wakeStartedAt === null ? 0 : (now - wakeStartedAt) / timing.wakingMs;
        return lerp(16, base, ease(progress));
      }
      default:
        return base;
    }
  }

  function breathingGoal(): number {
    if (reduced) return 0;
    if (state === 'locked' || state === 'stirring' || state === 'alarm') return 0;
    return state === 'sleeping' ? breathing.amplitude * 0.8 : breathing.amplitude;
  }

  function writeMembrane(now: number): void {
    if (membraneStart === null) {
      const due = (state === 'idleDrift' || state === 'lost') && now >= nextMembraneAt;
      const wakeDue =
        state === 'waking' && !wakeSweepDone && wakeStartedAt !== null && now - wakeStartedAt > timing.wakingMs * 0.55;
      if (!due && !wakeDue) return;
      membraneStart = now;
      if (wakeDue) wakeSweepDone = true;
    }
    const progress = (now - membraneStart) / timing.membraneSweepMs;
    if (progress >= 1) {
      membraneStart = null;
      nextMembraneAt = now + randomBetween(timing.membraneMinSeconds, timing.membraneMaxSeconds) * 1000;
      writeStyle(parts.membraneLeft, 'opacity', '0');
      writeStyle(parts.membraneRight, 'opacity', '0');
      return;
    }
    const opacity = (Math.sin(Math.PI * progress) * 0.9).toFixed(3);
    const transform = reduced ? 'translateX(0px) scaleX(4)' : `translateX(${(-100 + progress * 200).toFixed(2)}px)`;
    for (const membrane of [parts.membraneLeft, parts.membraneRight]) {
      writeStyle(membrane, 'transform', transform);
      writeStyle(membrane, 'opacity', opacity);
    }
  }

  function frame(now: number): void {
    raf = requestAnimationFrame(frame);
    const dt = lastFrameAt === null ? 0 : clamp((now - lastFrameAt) / 1000, 0, timing.maxFrameSeconds);
    lastFrameAt = now;

    source.tick(now);
    setState(resolveState(now), now);
    updateGoal(now);

    let offset = 0;
    if (swayStart !== null) {
      const elapsed = now - swayStart;
      if (elapsed >= timing.swayMs) swayStart = null;
      else offset = timing.swayAmplitude * Math.sin((elapsed / timing.swayMs) * Math.PI * 3) * (1 - elapsed / timing.swayMs);
    }

    const stiffness = stiffnessFor();
    stepSpring(lookX, clamp(goalX + offset, -1, 1), stiffness, dt);
    stepSpring(lookY, goalY, stiffness, dt);
    const rollGoal = clamp(
      lookX.value * rollTokens.offsetDegrees + lookX.velocity * rollTokens.velocityDegrees,
      -rollTokens.maxDegrees,
      rollTokens.maxDegrees,
    );
    stepSpring(roll, state === 'sleeping' ? 0 : rollGoal, springs.roll, dt);

    lid = approach(lid, lidGoal(now), dt, 0.3);
    disc = approach(disc, discGoal(now), dt, 0.5);
    pupil = approach(pupil, pupilGoal(now), dt, 0.35);
    breathAmplitude = approach(breathAmplitude, breathingGoal(), dt, 0.6);
    tuftLift = approach(tuftLift, state === 'locked' || state === 'alarm' ? 1 : state === 'stirring' ? 0.5 : 0, dt, 0.4);
    lean = approach(lean, state === 'alarm' ? 1.05 : 1, dt, 0.5);

    const period = state === 'sleeping' ? breathing.sleepingPeriodSeconds : breathing.periodSeconds;
    const breathe = 1 + breathAmplitude * Math.sin((now / 1000 / period) * Math.PI * 2);
    const squash = 1 - look.squash * Math.abs(lookX.value);
    const width = placement.width;
    writeStyle(
      parts.head,
      'transform',
      `translate3d(${(lookX.value * look.shiftX * width).toFixed(2)}px, ${(lookY.value * look.shiftY * width).toFixed(2)}px, 0) rotate(${roll.value.toFixed(2)}deg) scale(${(squash * lean * breathe).toFixed(4)}, ${(lean * breathe).toFixed(4)})`,
    );
    writeStyle(parts.eyeLayer, 'transform', `translate(${(lookX.value * look.eyeShiftX).toFixed(2)}px, ${(lookY.value * look.eyeShiftY).toFixed(2)}px)`);
    writeStyle(parts.disc, 'transform', `translate(${(lookX.value * look.discShiftX).toFixed(2)}px, ${(lookY.value * look.discShiftY).toFixed(2)}px)`);
    writeStyle(parts.disc, 'opacity', disc.toFixed(3));
    writeRadius(parts.pupilLeft, pupil);
    writeRadius(parts.pupilRight, pupil);

    const lidShift = `translateY(${(-lid * lidTokens.travel).toFixed(2)}px)`;
    writeStyle(parts.lidLeft, 'transform', lidShift);
    writeStyle(parts.lidRight, 'transform', lidShift);

    const lift = `translateY(${(-tuftLift * tufts.raise).toFixed(2)}px) rotate(${(-tuftLift * tufts.tiltDegrees).toFixed(2)}deg)`;
    writeStyle(parts.tuftLeft, 'transform', lift);
    writeStyle(parts.tuftRight, 'transform', lift);

    writeMembrane(now);
  }

  function onVisibilityChange(): void {
    if (document.hidden) {
      if (raf !== null) cancelAnimationFrame(raf);
      raf = null;
      return;
    }
    lastFrameAt = null;
    if (raf === null) raf = requestAnimationFrame(frame);
  }

  function start(): void {
    if (unsubscribe) return;
    unsubscribe = source.subscribe((gaze) => {
      target = gaze;
    });
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (!document.hidden) raf = requestAnimationFrame(frame);
  }

  function dispose(): void {
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null;
    unsubscribe?.();
    unsubscribe = null;
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }

  return {
    setDirective(next) {
      directive = next;
      if (next === 'waking') wakeStartedAt = null;
    },
    setPlacement(next) {
      placement = next;
    },
    setReducedMotion(next) {
      reduced = next;
    },
    setIdleForward(next) {
      idleForward = next;
    },
    force(next) {
      forced = next;
    },
    getState: () => state,
    start,
    dispose,
  };
}
