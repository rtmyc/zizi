import { create } from 'zustand';
import { buildInfo } from '@/config/buildInfo';
import { urlFlags } from '@/config/demo';
import { defaultScoreThreshold, defaultSettings, demoSettings, type UserSettings } from '@/config/settings';
import type { BrainState } from '@/core/brain/brainTypes';
import type { CameraStatus } from '@/core/camera/cameraTypes';
import { createWatchSession, type WatchSession } from '@/core/session/watchSession';
import type { Detection, MotionReading, TargetState } from '@/core/vision/visionTypes';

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
  delegate: 'GPU' | 'CPU' | null;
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
  debug: DebugState;
  setTarget: (target: TargetState) => void;
  setMotion: (motion: MotionReading) => void;
  setBrainState: (brainState: BrainState) => void;
  setStatusLine: (statusLine: StatusLine) => void;
  setSettings: (settings: Partial<UserSettings>) => void;
  setSound: (sound: Partial<SoundState>) => void;
  setCamera: (camera: CameraStatus) => void;
  setDebug: (debug: Partial<DebugState>) => void;
  startWatching: (video: HTMLVideoElement) => Promise<void>;
  stopWatching: () => void;
}

let session: WatchSession | null = null;

export const useZiziStore = create<ZiziState>()((set, get) => ({
  target: { x: 0.5, y: 0.5, size: 0, confidence: 0, present: false, lastSeenAt: null },
  motion: { moving: false, level: 0, centroid: null, luminance: 0 },
  brainState: 'ASLEEP',
  statusLine: 'asleep',
  settings: urlFlags.demo ? demoSettings : defaultSettings,
  sound: { muted: false, unlocked: false },
  camera: { kind: 'idle' },
  debug: {
    enabled: false,
    fps: 0,
    inferenceMs: 0,
    inferenceRate: 0,
    boxes: [],
    delegate: null,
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
  setDebug: (debug) => set((state) => ({ debug: { ...state.debug, ...debug } })),
  startWatching: (video) => {
    session ??= createWatchSession({ setCamera: (camera) => get().setCamera(camera) });
    return session.start(video);
  },
  stopWatching: () => {
    session?.stop();
  },
}));
