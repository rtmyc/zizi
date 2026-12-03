import type { MotionReading } from '@/core/vision/visionTypes';

export interface MotionGate {
  sample(video: HTMLVideoElement): MotionReading;
  reset(): void;
}

export const idleMotion: MotionReading = { moving: false, level: 0, centroid: null, luminance: 0 };

const width = 64;
const height = 48;
const pixelCount = width * height;
const warmupSamples = 8;
const noiseSmoothing = 0.05;
const exposureShiftLevel = 0.6;
const minPixelThreshold = 14;
const maxPixelThreshold = 70;
const minLevelThreshold = 0.01;

function create2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas 2D is not available');
  return context;
}

export function createMotionGate(): MotionGate {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = create2dContext(canvas);

  const current = new Float32Array(pixelCount);
  let previous: Float32Array | null = null;
  let noise = 2;
  let levelFloor = 0.002;
  let warmup = warmupSamples;

  function sample(video: HTMLVideoElement): MotionReading {
    context.drawImage(video, 0, 0, width, height);
    const { data } = context.getImageData(0, 0, width, height);

    let lumaSum = 0;
    for (let i = 0; i < pixelCount; i += 1) {
      const offset = i * 4;
      const grey = 0.299 * (data[offset] ?? 0) + 0.587 * (data[offset + 1] ?? 0) + 0.114 * (data[offset + 2] ?? 0);
      current[i] = grey;
      lumaSum += grey;
    }
    const luminance = lumaSum / (pixelCount * 255);

    if (!previous) {
      previous = new Float32Array(current);
      return { ...idleMotion, luminance };
    }

    // Night frames are noisy, so the per pixel threshold sits above the measured noise floor.
    const pixelThreshold = Math.min(maxPixelThreshold, Math.max(minPixelThreshold, noise * 4 + 8));
    let active = 0;
    let diffSum = 0;
    let sumX = 0;
    let sumY = 0;
    for (let i = 0; i < pixelCount; i += 1) {
      const diff = Math.abs((current[i] ?? 0) - (previous[i] ?? 0));
      diffSum += diff;
      if (diff > pixelThreshold) {
        active += 1;
        sumX += i % width;
        sumY += Math.floor(i / width);
      }
    }
    previous.set(current);

    const level = active / pixelCount;
    const exposureShift = level > exposureShiftLevel;
    const threshold = Math.max(minLevelThreshold, levelFloor * 3 + 0.004);
    const moving = warmup <= 0 && !exposureShift && level > threshold;
    if (warmup > 0) warmup -= 1;

    if (!moving && !exposureShift) {
      noise += (diffSum / pixelCount - noise) * noiseSmoothing;
      levelFloor += (level - levelFloor) * noiseSmoothing;
    }

    const centroid = moving && active > 0 ? { x: (sumX / active + 0.5) / width, y: (sumY / active + 0.5) / height } : null;
    return { moving, level, centroid, luminance };
  }

  function reset(): void {
    previous = null;
    warmup = warmupSamples;
  }

  return { sample, reset };
}
