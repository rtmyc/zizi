import type { CameraErrorCode, CameraFacing, CameraStatus } from '@/core/camera/cameraTypes';

export interface CameraManager {
  start(video: HTMLVideoElement, facing?: CameraFacing): Promise<void>;
  ensureLive(): Promise<void>;
  stop(): void;
  onStatus(listener: (status: CameraStatus) => void): () => void;
}

type StatusListener = (status: CameraStatus) => void;

function errorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error && typeof error.name === 'string') {
    return error.name;
  }
  return '';
}

function errorCode(error: unknown): CameraErrorCode {
  switch (errorName(error)) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'not-allowed';
    case 'NotReadableError':
    case 'AbortError':
      return 'not-readable';
    case 'NotFoundError':
      return 'not-found';
    case 'OverconstrainedError':
      return 'overconstrained';
    default:
      return 'unknown';
  }
}

function readFacing(value: string | undefined, requested: CameraFacing): CameraFacing {
  return value === 'environment' || value === 'user' ? value : requested;
}

function stopTracks(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop();
}

async function play(video: HTMLVideoElement): Promise<void> {
  try {
    await video.play();
  } catch (error) {
    if (errorName(error) !== 'AbortError') throw error;
  }
}

export function createCameraManager(): CameraManager {
  const listeners = new Set<StatusListener>();
  let generation = 0;
  let stream: MediaStream | null = null;
  let attached: HTMLVideoElement | null = null;
  let wantedFacing: CameraFacing = 'user';
  let pending: Promise<void> | null = null;

  function setStatus(next: CameraStatus): void {
    for (const listener of listeners) listener(next);
  }

  function release(): void {
    if (stream) {
      stopTracks(stream);
      stream = null;
    }
    if (attached) attached.srcObject = null;
  }

  async function acquire(facing: CameraFacing, isCurrent: () => boolean): Promise<MediaStream> {
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false,
      });
    } catch (error) {
      const name = errorName(error);
      if (isCurrent() && (name === 'NotFoundError' || name === 'OverconstrainedError')) {
        return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      throw error;
    }
  }

  async function open(token: number, video: HTMLVideoElement, facing: CameraFacing): Promise<void> {
    const isCurrent = (): boolean => token === generation;
    setStatus({ kind: 'starting' });

    if (!window.isSecureContext) {
      setStatus({ kind: 'error', code: 'insecure-context' });
      return;
    }
    if (typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      setStatus({ kind: 'error', code: 'unknown' });
      return;
    }

    let acquired: MediaStream;
    try {
      acquired = await acquire(facing, isCurrent);
    } catch (error) {
      if (isCurrent()) setStatus({ kind: 'error', code: errorCode(error) });
      return;
    }

    if (!isCurrent()) {
      stopTracks(acquired);
      return;
    }

    stream = acquired;
    video.srcObject = acquired;
    const track = acquired.getVideoTracks()[0];

    // Browsers end camera tracks while a page is hidden. ensureLive restarts them on return.
    track?.addEventListener('ended', () => {
      if (!isCurrent() || stream !== acquired || document.visibilityState === 'hidden') return;
      release();
      setStatus({ kind: 'error', code: 'not-readable' });
    });

    try {
      await play(video);
    } catch {
      if (isCurrent()) {
        release();
        setStatus({ kind: 'error', code: 'unknown' });
      }
      return;
    }
    if (!isCurrent()) return;

    const settings = track?.getSettings();
    setStatus({
      kind: 'live',
      facing: readFacing(settings?.facingMode, facing),
      width: settings?.width ?? video.videoWidth,
      height: settings?.height ?? video.videoHeight,
    });
  }

  function start(video: HTMLVideoElement, facing: CameraFacing = 'user'): Promise<void> {
    if (attached === video && (pending || stream) && facing === wantedFacing) return pending ?? Promise.resolve();
    if (attached !== null || stream) stop();

    generation += 1;
    const token = generation;
    attached = video;
    wantedFacing = facing;
    const run = open(token, video, facing).finally(() => {
      if (pending === run) pending = null;
    });
    pending = run;
    return run;
  }

  function stop(): void {
    generation += 1;
    pending = null;
    release();
    attached = null;
    setStatus({ kind: 'idle' });
  }

  async function ensureLive(): Promise<void> {
    const video = attached;
    if (!video) return;
    if (pending) {
      await pending;
      return;
    }
    if (!stream) return;

    const track = stream.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') {
      const facing = wantedFacing;
      stop();
      await start(video, facing);
      return;
    }
    if (video.paused) {
      const token = generation;
      try {
        await play(video);
      } catch {
        if (token === generation) {
          release();
          setStatus({ kind: 'error', code: 'unknown' });
        }
      }
    }
  }

  function onStatus(listener: StatusListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return { start, ensureLive, stop, onStatus };
}
