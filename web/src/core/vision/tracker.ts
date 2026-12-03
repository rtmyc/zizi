import type { Detection, TargetState } from '@/core/vision/visionTypes';

export interface Tracker {
  update(detections: Detection[], nowMs: number): TargetState;
  reset(): void;
  readonly sampleIntervalMs: number;
}

export const absentTarget: TargetState = {
  x: 0.5,
  y: 0.5,
  size: 0,
  confidence: 0,
  present: false,
  lastSeenAt: null,
};

const smoothingTauMs = 150;
const minHoldMs = 400;
const maxHoldMs = 1200;
const minIntervalMs = 20;
const maxIntervalMs = 3000;
const defaultIntervalMs = 500;

function pick(detections: Detection[], present: boolean, x: number, y: number): Detection | null {
  let best: Detection | null = null;
  let bestValue = Number.POSITIVE_INFINITY;
  for (const detection of detections) {
    const { box, score } = detection;
    const value = present
      ? (box.x + box.w / 2 - x) ** 2 + (box.y + box.h / 2 - y) ** 2
      : -score * box.w * box.h;
    if (value < bestValue) {
      best = detection;
      bestValue = value;
    }
  }
  return best;
}

export function createTracker(): Tracker {
  let x = absentTarget.x;
  let y = absentTarget.y;
  let size = 0;
  let confidence = 0;
  let present = false;
  let lastSeenAt: number | null = null;
  let lastUpdateAt: number | null = null;
  let intervalMs = defaultIntervalMs;

  function update(detections: Detection[], nowMs: number): TargetState {
    if (lastUpdateAt !== null) {
      intervalMs = Math.min(maxIntervalMs, Math.max(minIntervalMs, nowMs - lastUpdateAt));
    }
    const holdMs = Math.min(maxHoldMs, Math.max(minHoldMs, 2 * intervalMs));
    const chosen = pick(detections, present, x, y);

    if (chosen) {
      const cx = chosen.box.x + chosen.box.w / 2;
      const cy = chosen.box.y + chosen.box.h / 2;
      if (!present || lastUpdateAt === null) {
        x = cx;
        y = cy;
      } else {
        const alpha = 1 - Math.exp(-(nowMs - lastUpdateAt) / smoothingTauMs);
        x += (cx - x) * alpha;
        y += (cy - y) * alpha;
      }
      size = Math.max(chosen.box.w, chosen.box.h);
      confidence = chosen.score;
      lastSeenAt = nowMs;
      present = true;
    } else if (lastSeenAt === null || nowMs - lastSeenAt > holdMs) {
      present = false;
      confidence = 0;
    }

    lastUpdateAt = nowMs;
    return { x, y, size, confidence, present, lastSeenAt };
  }

  function reset(): void {
    x = absentTarget.x;
    y = absentTarget.y;
    size = 0;
    confidence = 0;
    present = false;
    lastSeenAt = null;
    lastUpdateAt = null;
    intervalMs = defaultIntervalMs;
  }

  return {
    update,
    reset,
    get sampleIntervalMs() {
      return intervalMs;
    },
  };
}
