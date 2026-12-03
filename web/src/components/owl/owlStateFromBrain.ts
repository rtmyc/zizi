import type { OwlDirective } from '@/components/owl/owlController';

export interface OwlSignals {
  aimVisible: boolean;
  cameraLive: boolean;
  moving: boolean;
  personPresent: boolean;
}

export function owlDirectiveFor(signals: OwlSignals): OwlDirective {
  if (signals.aimVisible) return 'sleeping';
  if (signals.cameraLive && signals.moving && !signals.personPresent) return 'stirring';
  return 'idle';
}
