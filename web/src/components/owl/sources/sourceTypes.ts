export interface GazeTarget {
  x: number;
  y: number;
  present: boolean;
  at: number;
  kind: 'person' | 'motion' | 'pointer';
  light?: number;
}

export interface TargetSource {
  subscribe(listener: (target: GazeTarget) => void): () => void;
}
