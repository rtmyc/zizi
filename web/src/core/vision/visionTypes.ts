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

export interface TargetState {
  x: number;
  y: number;
  size: number;
  confidence: number;
  present: boolean;
  lastSeenAt: number | null;
}

export type Delegate = 'GPU' | 'CPU';

export type DetectorStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface VisionStats {
  detector: DetectorStatus;
  delegate: Delegate | null;
  inferenceMs: number;
  inferenceRate: number;
  boxes: Detection[];
}
