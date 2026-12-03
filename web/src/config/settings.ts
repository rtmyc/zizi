import type { BrainConfig } from '@/core/brain/brainTypes';

export interface UserSettings {
  confirmWithAws: boolean;
  confirmDelayMs: number;
  cooldownMs: number;
}

export const defaultScoreThreshold = 0.3;

export const brainDefaults: BrainConfig = {
  confirmDelayMs: 1500,
  lostMs: 1500,
  stirTimeoutMs: 5000,
  verdictTimeoutMs: 5000,
  seenHoldMs: 4000,
  cooldownMs: 60000,
  dismissCooldownMs: 20000,
};

export const brainDemo: BrainConfig = {
  ...brainDefaults,
  confirmDelayMs: 800,
  cooldownMs: 15000,
  dismissCooldownMs: 8000,
};

export const defaultSettings: UserSettings = {
  confirmWithAws: true,
  confirmDelayMs: brainDefaults.confirmDelayMs,
  cooldownMs: brainDefaults.cooldownMs,
};

export const demoSettings: UserSettings = {
  ...defaultSettings,
  confirmDelayMs: brainDemo.confirmDelayMs,
  cooldownMs: brainDemo.cooldownMs,
};
