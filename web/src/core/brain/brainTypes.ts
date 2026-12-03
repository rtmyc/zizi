export type BrainState = 'ASLEEP' | 'STIRRING' | 'WATCHING' | 'CONFIRMING' | 'SEEN' | 'COOLDOWN';

export type Verdict = 'confirmed' | 'dismissed' | 'unconfirmed' | 'queued';

export interface BrainConfig {
  confirmDelayMs: number;
  lostMs: number;
  stirTimeoutMs: number;
  verdictTimeoutMs: number;
  seenHoldMs: number;
  cooldownMs: number;
  dismissCooldownMs: number;
}
