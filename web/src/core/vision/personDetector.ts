import type { ObjectDetector } from '@mediapipe/tasks-vision';
import { loadVision } from '@/core/vision/mediapipe';
import type { Delegate, Detection, RawDetection } from '@/core/vision/visionTypes';

export interface PersonDetector {
  load(preferred: Delegate): Promise<{ delegate: Delegate }>;
  detect(video: HTMLVideoElement, nowMs: number): Detection[];
  close(): void;
  readonly raw: RawDetection | null;
}

export interface PersonDetectorOptions {
  assetBase: string;
  scoreThreshold: number;
}

const modelFile = 'models/efficientdet_lite0.tflite';
const maxResults = 3;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function createPersonDetector(options: PersonDetectorOptions): PersonDetector {
  let detector: ObjectDetector | null = null;
  let generation = 0;
  let lastTimestamp = Number.NEGATIVE_INFINITY;
  let raw: RawDetection | null = null;

  async function load(preferred: Delegate): Promise<{ delegate: Delegate }> {
    generation += 1;
    const token = generation;
    detector?.close();
    detector = null;

    const { vision, fileset } = await loadVision(options.assetBase);

    async function create(delegate: Delegate): Promise<ObjectDetector> {
      return vision.ObjectDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${options.assetBase}${modelFile}`, delegate },
        runningMode: 'VIDEO',
        categoryAllowlist: ['person'],
        maxResults,
        scoreThreshold: options.scoreThreshold,
      });
    }

    let created: ObjectDetector;
    let used: Delegate = preferred;
    try {
      created = await create(preferred);
    } catch (error) {
      if (preferred !== 'GPU') throw error;
      used = 'CPU';
      created = await create('CPU');
    }

    if (token !== generation) {
      created.close();
      throw new Error('Detector load was cancelled');
    }
    detector = created;
    lastTimestamp = Number.NEGATIVE_INFINITY;
    raw = null;
    return { delegate: used };
  }

  function detect(video: HTMLVideoElement, nowMs: number): Detection[] {
    if (!detector) return [];
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (width === 0 || height === 0) return [];

    const timestamp = Math.max(nowMs, lastTimestamp + 1);
    lastTimestamp = timestamp;
    const result = detector.detectForVideo(video, timestamp);

    const detections: Detection[] = [];
    let top: { score: number; category: string | null; box: RawDetection['topBox'] } | null = null;
    for (const item of result.detections) {
      const box = item.boundingBox;
      const score = item.categories[0]?.score ?? 0;
      if (box && (!top || score > top.score)) {
        top = {
          score,
          category: item.categories[0]?.categoryName ?? null,
          box: { x: box.originX, y: box.originY, w: box.width, h: box.height },
        };
      }
      if (!box) continue;
      const x = clamp01(box.originX / width);
      const y = clamp01(box.originY / height);
      detections.push({
        box: {
          x,
          y,
          w: Math.min(1 - x, box.width / width),
          h: Math.min(1 - y, box.height / height),
        },
        score,
      });
    }
    raw = {
      count: result.detections.length,
      topScore: top?.score ?? null,
      topCategory: top?.category ?? null,
      topBox: top?.box ?? null,
    };
    return detections;
  }

  function close(): void {
    generation += 1;
    detector?.close();
    detector = null;
  }

  return {
    load,
    detect,
    close,
    get raw() {
      return raw;
    },
  };
}
