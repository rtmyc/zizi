import type { ObjectDetector } from '@mediapipe/tasks-vision';
import type { Delegate, Detection } from '@/core/vision/visionTypes';

export interface PersonDetector {
  load(preferred: Delegate): Promise<{ delegate: Delegate }>;
  detect(video: HTMLVideoElement, nowMs: number): Detection[];
  close(): void;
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

  async function load(preferred: Delegate): Promise<{ delegate: Delegate }> {
    generation += 1;
    const token = generation;
    detector?.close();
    detector = null;

    const vision = await import('@mediapipe/tasks-vision');
    const fileset = await vision.FilesetResolver.forVisionTasks(`${options.assetBase}wasm`);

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
    for (const item of result.detections) {
      const box = item.boundingBox;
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
        score: item.categories[0]?.score ?? 0,
      });
    }
    return detections;
  }

  function close(): void {
    generation += 1;
    detector?.close();
    detector = null;
  }

  return { load, detect, close };
}
