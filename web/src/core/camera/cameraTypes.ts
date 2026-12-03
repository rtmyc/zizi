export type CameraFacing = 'environment' | 'user';

export type CameraErrorCode =
  | 'not-allowed'
  | 'not-readable'
  | 'not-found'
  | 'overconstrained'
  | 'insecure-context'
  | 'unknown';

export type CameraStatus =
  | { kind: 'idle' }
  | { kind: 'starting' }
  | { kind: 'live'; facing: CameraFacing | 'unknown'; width: number; height: number }
  | { kind: 'error'; code: CameraErrorCode };
