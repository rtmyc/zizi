export interface GazeTarget {
  x: number;
  y: number;
  present: boolean;
  at: number;
  kind: 'person' | 'motion' | 'pointer';
  aim?: 'eyes' | 'head';
  light?: number;
  level?: number;
}

export interface TargetSource {
  subscribe(listener: (target: GazeTarget) => void): () => void;
}

export interface AttentionSource extends TargetSource {
  tick(nowMs: number): void;
}
