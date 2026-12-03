import type { Box, Detection, FaceObservation, TargetState } from '@/core/vision/visionTypes';

export interface Tracker {
  update(detections: Detection[], nowMs: number, faces?: FaceObservation[]): TargetState;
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
  aim: 'head',
};

const smoothingTauMs = 150;
const blendTauMs = 300;
const headOffset = 0.12;
const faceFreshMs = 500;
const faceStreakNeeded = 2;
const minOverlap = 0.1;
const switchOverlap = 0.3;
const switchStreakNeeded = 2;
const minHoldMs = 400;
const maxHoldMs = 1200;
const minIntervalMs = 20;
const maxIntervalMs = 3000;
const defaultIntervalMs = 500;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function overlap(a: Box, b: Box): number {
  const width = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (width <= 0 || height <= 0) return 0;
  const shared = width * height;
  return shared / (a.w * a.h + b.w * b.h - shared);
}

function strongest(detections: Detection[]): Detection | null {
  let best: Detection | null = null;
  let bestValue = Number.NEGATIVE_INFINITY;
  for (const detection of detections) {
    const value = detection.score * detection.box.w * detection.box.h;
    if (value > bestValue) {
      best = detection;
      bestValue = value;
    }
  }
  return best;
}

function bestOverlap(detections: Detection[], box: Box): { detection: Detection; value: number } | null {
  let best: { detection: Detection; value: number } | null = null;
  for (const detection of detections) {
    const value = overlap(detection.box, box);
    if (!best || value > best.value) best = { detection, value };
  }
  return best;
}

function faceInside(faces: FaceObservation[], person: Detection, headX: number): FaceObservation | null {
  let best: FaceObservation | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  const { box } = person;
  for (const face of faces) {
    const cx = face.box.x + face.box.w / 2;
    const cy = face.box.y + face.box.h / 2;
    const inside = cx >= box.x && cx <= box.x + box.w && cy >= box.y && cy <= box.y + box.h;
    const distance = Math.abs(cx - headX);
    if (inside && distance < bestDistance) {
      best = face;
      bestDistance = distance;
    }
  }
  return best;
}

export function createTracker(): Tracker {
  let headX = absentTarget.x;
  let headY = absentTarget.y;
  let eyesX = absentTarget.x;
  let eyesY = absentTarget.y;
  let eyesKnown = false;
  let weight = 0;
  let size = 0;
  let confidence = 0;
  let present = false;
  let trackedBox: Box | null = null;
  let pendingBox: Box | null = null;
  let pendingStreak = 0;
  let faceStreak = 0;
  let lastSeenAt: number | null = null;
  let lastFaceAt: number | null = null;
  let lastUpdateAt: number | null = null;
  let intervalMs = defaultIntervalMs;

  function choose(detections: Detection[]): Detection | null {
    if (!present || !trackedBox) {
      pendingBox = null;
      pendingStreak = 0;
      return strongest(detections);
    }
    const match = bestOverlap(detections, trackedBox);
    if (match && match.value >= minOverlap) {
      pendingBox = null;
      pendingStreak = 0;
      return match.detection;
    }

    const candidate = strongest(detections);
    if (!candidate) {
      pendingBox = null;
      pendingStreak = 0;
      return null;
    }
    if (pendingBox && overlap(candidate.box, pendingBox) >= switchOverlap) {
      pendingStreak += 1;
    } else {
      pendingStreak = 1;
    }
    pendingBox = candidate.box;
    if (pendingStreak >= switchStreakNeeded) {
      pendingBox = null;
      pendingStreak = 0;
      return candidate;
    }
    return null;
  }

  function update(detections: Detection[], nowMs: number, faces: FaceObservation[] = []): TargetState {
    const dt = lastUpdateAt === null ? 0 : Math.max(0, nowMs - lastUpdateAt);
    if (lastUpdateAt !== null) {
      intervalMs = Math.min(maxIntervalMs, Math.max(minIntervalMs, nowMs - lastUpdateAt));
    }
    const holdMs = Math.min(maxHoldMs, Math.max(minHoldMs, 2 * intervalMs));
    const switched = present && trackedBox !== null;
    const chosen = choose(detections);
    const acquired = chosen !== null && (!present || (switched && trackedBox && overlap(chosen.box, trackedBox) < minOverlap));

    if (chosen) {
      const targetX = chosen.box.x + chosen.box.w / 2;
      const targetY = clamp01(chosen.box.y + headOffset * chosen.box.h);
      const smooth = !acquired && present && lastUpdateAt !== null;
      const alpha = smooth ? 1 - Math.exp(-dt / smoothingTauMs) : 1;
      headX += (targetX - headX) * alpha;
      headY += (targetY - headY) * alpha;

      if (acquired) {
        faceStreak = 0;
        eyesKnown = false;
        lastFaceAt = null;
      }

      const face = faceInside(faces, chosen, targetX);
      if (face) {
        faceStreak += 1;
        if (faceStreak >= faceStreakNeeded) {
          const eyesAlpha = eyesKnown && lastFaceAt !== null && nowMs - lastFaceAt <= faceFreshMs ? alpha : 1;
          eyesX += (face.eyes.x - eyesX) * eyesAlpha;
          eyesY += (face.eyes.y - eyesY) * eyesAlpha;
          eyesKnown = true;
          lastFaceAt = nowMs;
        }
      } else {
        faceStreak = 0;
      }

      if (acquired) weight = 0;
      trackedBox = chosen.box;
      size = Math.max(chosen.box.w, chosen.box.h);
      confidence = chosen.score;
      lastSeenAt = nowMs;
      present = true;
    } else if (lastSeenAt === null || nowMs - lastSeenAt > holdMs) {
      present = false;
      trackedBox = null;
      confidence = 0;
      faceStreak = 0;
    }

    const faceFresh = eyesKnown && lastFaceAt !== null && nowMs - lastFaceAt <= faceFreshMs;
    const goal = faceFresh ? 1 : 0;
    if (!acquired) weight += (goal - weight) * (1 - Math.exp(-dt / blendTauMs));

    lastUpdateAt = nowMs;
    return {
      x: headX + (eyesX - headX) * weight,
      y: headY + (eyesY - headY) * weight,
      size,
      confidence,
      present,
      lastSeenAt,
      aim: weight >= 0.5 ? 'eyes' : 'head',
    };
  }

  function reset(): void {
    headX = absentTarget.x;
    headY = absentTarget.y;
    eyesX = absentTarget.x;
    eyesY = absentTarget.y;
    eyesKnown = false;
    weight = 0;
    size = 0;
    confidence = 0;
    present = false;
    trackedBox = null;
    pendingBox = null;
    pendingStreak = 0;
    faceStreak = 0;
    lastSeenAt = null;
    lastFaceAt = null;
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
