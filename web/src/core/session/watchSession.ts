import { createCameraManager, type CameraManager } from '@/core/camera/cameraManager';
import type { CameraStatus } from '@/core/camera/cameraTypes';

export interface SessionSink {
  setCamera(status: CameraStatus): void;
}

export interface WatchSession {
  start(video: HTMLVideoElement): Promise<void>;
  stop(): void;
}

export function createWatchSession(
  sink: SessionSink,
  camera: CameraManager = createCameraManager(),
): WatchSession {
  let video: HTMLVideoElement | null = null;
  let unsubscribe: (() => void) | null = null;

  function onVisibilityChange(): void {
    if (document.hidden) {
      video?.pause();
      return;
    }
    void camera.ensureLive();
  }

  async function start(target: HTMLVideoElement): Promise<void> {
    if (!unsubscribe) {
      unsubscribe = camera.onStatus((status) => sink.setCamera(status));
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    video = target;
    await camera.start(target);
  }

  function stop(): void {
    camera.stop();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    unsubscribe?.();
    unsubscribe = null;
    video = null;
  }

  return { start, stop };
}
