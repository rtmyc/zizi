import type { FaceDetector as MediaPipeFaceDetector } from '@mediapipe/tasks-vision';
import { loadVision } from '@/core/vision/mediapipe';
import type { Delegate, FaceObservation } from '@/core/vision/visionTypes';

export interface FaceDetectorModule {
  load(delegate: Delegate): Promise<void>;
  detect(video: HTMLVideoElement, nowMs: number): FaceObservation[];
  close(): void;
}

export interface FaceDetectorOptions {
  assetBase: string;
}

const modelFile = 'models/blaze_face_short_range.tflite';
const minDetectionConfidence = 0.5;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function createFaceDetector(options: FaceDetectorOptions): FaceDetectorModule {
  let detector: MediaPipeFaceDetector | null = null;
  let generation = 0;
  let lastTimestamp = Number.NEGATIVE_INFINITY;

  async function load(delegate: Delegate): Promise<void> {
    generation += 1;
    const token = generation;
    detector?.close();
    detector = null;

    const { vision, fileset } = await loadVision(options.assetBase);
    const created = await vision.FaceDetector.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `${options.assetBase}${modelFile}`, delegate },
      runningMode: 'VIDEO',
      minDetectionConfidence,
    });

    if (token !== generation) {
      created.close();
      throw new Error('Face detector load was cancelled');
    }
    detector = created;
    lastTimestamp = Number.NEGATIVE_INFINITY;
  }

  function detect(video: HTMLVideoElement, nowMs: number): FaceObservation[] {
    if (!detector) return [];
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (width === 0 || height === 0) return [];

    const timestamp = Math.max(nowMs, lastTimestamp + 1);
    lastTimestamp = timestamp;
    const result = detector.detectForVideo(video, timestamp);

    const faces: FaceObservation[] = [];
    for (const item of result.detections) {
      const box = item.boundingBox;
      const rightEye = item.keypoints[0];
      const leftEye = item.keypoints[1];
      if (!box || !rightEye || !leftEye) continue;
      const x = clamp01(box.originX / width);
      const y = clamp01(box.originY / height);
      faces.push({
        box: {
          x,
          y,
          w: Math.min(1 - x, box.width / width),
          h: Math.min(1 - y, box.height / height),
        },
        eyes: { x: clamp01((rightEye.x + leftEye.x) / 2), y: clamp01((rightEye.y + leftEye.y) / 2) },
      });
    }
    return faces;
  }

  function close(): void {
    generation += 1;
    detector?.close();
    detector = null;
  }

  return { load, detect, close };
}
