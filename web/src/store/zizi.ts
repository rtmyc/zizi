import { create } from 'zustand';
import { buildInfo } from '@/config/buildInfo';
import { urlFlags } from '@/config/demo';
import { defaultScoreThreshold, defaultSettings, demoSettings, type UserSettings } from '@/config/settings';
import type { OwlState } from '@/components/owl/owlController';
import type { BrainState } from '@/core/brain/brainTypes';
import type { CameraStatus } from '@/core/camera/cameraTypes';
import { createWatchSession, type ResumeNotice, type SessionSink, type WatchSession } from '@/core/session/watchSession';
import type {
  Box,
  Delegate,
  Detection,
  DetectorStatus,
  MotionReading,
  RawDetection,
  TargetState,
} from '@/core/vision/visionTypes';

export type StatusLine = 'asleep' | 'stirring' | 'watching' | 'confirming' | 'seen' | 'queued';

export interface SoundState {
  muted: boolean;
  unlocked: boolean;
}

export interface DebugState {
  enabled: boolean;
  fps: number;
  inferenceMs: number;
  inferenceRate: number;
  boxes: Detection[];
  faces: Box[];
  raw: RawDetection | null;
  delegate: Delegate | null;
  detector: DetectorStatus;
  face: DetectorStatus;
  owlState: OwlState;
  forcedOwlState: OwlState | null;
  scoreThreshold: number;
  buildId: string;
  updateWaiting: boolean;
}

export interface ZiziState {
  target: TargetState;
  motion: MotionReading;
  brainState: BrainState;
  statusLine: StatusLine;
  settings: UserSettings;
  sound: SoundState;
  camera: CameraStatus;
  aimOpen: boolean;
  resumeNotice: ResumeNotice | null;
  debug: DebugState;
  setTarget: (target: TargetState) => void;
  setMotion: (motion: MotionReading) => void;
  setBrainState: (brainState: BrainState) => void;
  setStatusLine: (statusLine: StatusLine) => void;
  setSettings: (settings: Partial<UserSettings>) => void;
  setSound: (sound: Partial<SoundState>) => void;
  setCamera: (camera: CameraStatus) => void;
  setAimOpen: (aimOpen: boolean) => void;
  setDebug: (debug: Partial<DebugState>) => void;
  attachVideo: (video: HTMLVideoElement | null) => void;
  getVideo: () => HTMLVideoElement | null;
  startWatching: () => Promise<void>;
  switchCamera: () => Promise<void>;
  stopWatching: () => void;
}

let session: WatchSession | null = null;
let videoElement: HTMLVideoElement | null = null;

export const useZiziStore = create<ZiziState>()((set, get) => ({
  target: { x: 0.5, y: 0.5, size: 0, confidence: 0, present: false, lastSeenAt: null, aim: 'head' },
  motion: { moving: false, level: 0, centroid: null, luminance: 0 },
  brainState: 'ASLEEP',
  statusLine: 'asleep',
  settings: urlFlags.demo ? demoSettings : defaultSettings,
  sound: { muted: false, unlocked: false },
  camera: { kind: 'idle' },
  aimOpen: false,
  resumeNotice: null,
  debug: {
    enabled: false,
    fps: 0,
    inferenceMs: 0,
    inferenceRate: 0,
    boxes: [],
    faces: [],
    raw: null,
    delegate: null,
    detector: 'idle',
    face: 'idle',
    owlState: 'idleDrift',
    forcedOwlState: null,
    scoreThreshold: urlFlags.score ?? defaultScoreThreshold,
    buildId: buildInfo.id,
    updateWaiting: false,
  },
  setTarget: (target) => set({ target }),
  setMotion: (motion) => set({ motion }),
  setBrainState: (brainState) => set({ brainState }),
  setStatusLine: (statusLine) => set({ statusLine }),
  setSettings: (settings) => set((state) => ({ settings: { ...state.settings, ...settings } })),
  setSound: (sound) => set((state) => ({ sound: { ...state.sound, ...sound } })),
  setCamera: (camera) => set({ camera }),
  setAimOpen: (aimOpen) => set({ aimOpen }),
  setDebug: (debug) => set((state) => ({ debug: { ...state.debug, ...debug } })),
  attachVideo: (video) => {
    videoElement = video;
    if (!video) session?.stop();
  },
  getVideo: () => videoElement,
  startWatching: () => {
    const video = videoElement;
    if (!video) return Promise.resolve();
    if (!session) {
      const sink: SessionSink = {
        setCamera: (camera) => get().setCamera(camera),
        setMotion: (motion) => get().setMotion(motion),
        setTarget: (target) => get().setTarget(target),
        setVisionStats: ({ detector, face, delegate, inferenceMs, inferenceRate, boxes, faces, raw }) =>
          get().setDebug({ detector, face, delegate, inferenceMs, inferenceRate, boxes, faces, raw }),
        setResumeNotice: (resumeNotice) => set({ resumeNotice }),
      };
      session = createWatchSession(sink, {
        vision: {
          preferredDelegate: urlFlags.useGpu ? 'GPU' : 'CPU',
          scoreThreshold: get().debug.scoreThreshold,
          assetBase: import.meta.env.BASE_URL,
        },
      });
    }
    set({ aimOpen: true });
    return session.start(video);
  },
  switchCamera: () => {
    if (!session) return Promise.resolve();
    set({ aimOpen: true });
    return session.switchCamera();
  },
  stopWatching: () => {
    set({ aimOpen: false });
    session?.stop();
  },
}));
