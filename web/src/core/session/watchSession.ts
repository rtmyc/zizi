import { createCameraManager, type CameraManager } from '@/core/camera/cameraManager';
import type { CameraFacing, CameraStatus } from '@/core/camera/cameraTypes';
import { createVisionLoop, type VisionOptions } from '@/core/vision/visionLoop';
import type { MotionReading, TargetState, VisionStats } from '@/core/vision/visionTypes';

export interface ResumeNotice {
  fromMs: number;
  toMs: number;
}

export interface SessionSink {
  setCamera(status: CameraStatus): void;
  setMotion(motion: MotionReading): void;
  setTarget(target: TargetState): void;
  setVisionStats(stats: VisionStats): void;
  setResumeNotice(notice: ResumeNotice | null): void;
}

export interface SessionOptions {
  vision: VisionOptions;
}

export interface WatchSession {
  start(video: HTMLVideoElement): Promise<void>;
  switchCamera(): Promise<void>;
  stop(): void;
}

const releaseAfterMs = 10_000;
const noticeMs = 8_000;

export function createWatchSession(
  sink: SessionSink,
  options: SessionOptions,
  camera: CameraManager = createCameraManager(),
): WatchSession {
  const loop = createVisionLoop(
    {
      setMotion: (motion) => sink.setMotion(motion),
      setTarget: (target) => sink.setTarget(target),
      setStats: (stats) => sink.setVisionStats(stats),
    },
    options.vision,
  );

  let video: HTMLVideoElement | null = null;
  let facing: CameraFacing = 'user';
  let unsubscribe: (() => void) | null = null;
  let status: CameraStatus = { kind: 'idle' };
  let hiddenAt: number | null = null;
  let hiddenWhileLive = false;
  let released = false;
  let pendingNotice: ResumeNotice | null = null;
  let releaseTimer: ReturnType<typeof setTimeout> | null = null;
  let noticeTimer: ReturnType<typeof setTimeout> | null = null;

  function clearReleaseTimer(): void {
    if (releaseTimer !== null) clearTimeout(releaseTimer);
    releaseTimer = null;
  }

  function clearNoticeTimer(): void {
    if (noticeTimer !== null) clearTimeout(noticeTimer);
    noticeTimer = null;
  }

  function showNotice(notice: ResumeNotice): void {
    clearNoticeTimer();
    sink.setResumeNotice(notice);
    noticeTimer = setTimeout(() => {
      noticeTimer = null;
      sink.setResumeNotice(null);
    }, noticeMs);
  }

  function handleStatus(next: CameraStatus): void {
    status = next;
    sink.setCamera(next);
    if (next.kind === 'live') {
      if (video) loop.start(video);
      if (pendingNotice) {
        showNotice(pendingNotice);
        pendingNotice = null;
      }
      return;
    }
    loop.stop();
    if (next.kind === 'error') pendingNotice = null;
  }

  function releaseCamera(): void {
    releaseTimer = null;
    released = true;
    camera.stop();
  }

  function onVisibilityChange(): void {
    if (document.hidden) {
      hiddenAt = Date.now();
      hiddenWhileLive = status.kind === 'live';
      video?.pause();
      if (hiddenWhileLive) releaseTimer = setTimeout(releaseCamera, releaseAfterMs);
      return;
    }

    clearReleaseTimer();
    const left = hiddenAt;
    hiddenAt = null;
    if (!video) return;

    const returnedAt = Date.now();
    const away = left === null ? 0 : returnedAt - left;
    if (hiddenWhileLive && (released || away >= releaseAfterMs)) {
      if (!released) camera.stop();
      released = false;
      pendingNotice = { fromMs: left ?? returnedAt, toMs: returnedAt };
      void camera.start(video, facing);
      return;
    }

    released = false;
    void camera.ensureLive();
  }

  async function start(target: HTMLVideoElement): Promise<void> {
    if (!unsubscribe) {
      unsubscribe = camera.onStatus(handleStatus);
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    video = target;
    await camera.start(target, facing);
  }

  async function switchCamera(): Promise<void> {
    if (!video) return;
    facing = facing === 'user' ? 'environment' : 'user';
    await camera.start(video, facing);
  }

  function stop(): void {
    clearReleaseTimer();
    clearNoticeTimer();
    pendingNotice = null;
    released = false;
    hiddenAt = null;
    sink.setResumeNotice(null);
    camera.stop();
    loop.dispose();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    unsubscribe?.();
    unsubscribe = null;
    video = null;
  }

  return { start, switchCamera, stop };
}
