import type { FilesetResolver } from '@mediapipe/tasks-vision';

type WasmFileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;

export type VisionModule = typeof import('@mediapipe/tasks-vision');

export interface LoadedVision {
  vision: VisionModule;
  fileset: WasmFileset;
}

let cached: Promise<LoadedVision> | null = null;

export function loadVision(assetBase: string): Promise<LoadedVision> {
  if (cached) return cached;
  const promise = (async (): Promise<LoadedVision> => {
    const vision = await import('@mediapipe/tasks-vision');
    const fileset = await vision.FilesetResolver.forVisionTasks(`${assetBase}wasm`);
    return { vision, fileset };
  })();
  promise.catch(() => {
    if (cached === promise) cached = null;
  });
  cached = promise;
  return promise;
}
