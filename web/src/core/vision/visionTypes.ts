export interface Point {
  x: number;
  y: number;
}

export interface MotionReading {
  moving: boolean;
  level: number;
  centroid: Point | null;
  luminance: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Detection {
  box: Box;
  score: number;
}

export interface FaceObservation {
  box: Box;
  eyes: Point;
}

export type GazeAim = 'eyes' | 'head';

export interface TargetState {
  x: number;
  y: number;
  size: number;
  confidence: number;
  present: boolean;
  lastSeenAt: number | null;
  aim: GazeAim;
}

export type Delegate = 'GPU' | 'CPU';

export type DetectorStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface RawDetection {
  count: number;
  topScore: number | null;
  topCategory: string | null;
  topBox: Box | null;
}

export interface VisionStats {
  detector: DetectorStatus;
  face: DetectorStatus;
  delegate: Delegate | null;
  inferenceMs: number;
  inferenceRate: number;
  boxes: Detection[];
  faces: Box[];
  raw: RawDetection | null;
}
