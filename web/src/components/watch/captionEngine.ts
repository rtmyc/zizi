import type { TranslationKey } from '@/i18n/t';
import type { StatusLine } from '@/store/zizi';

export interface CaptionInput {
  now: number;
  live: boolean;
  aimOpen: boolean;
  present: boolean;
  x: number;
  size: number;
  moving: boolean;
}

export interface CaptionOutput {
  key: TranslationKey | null;
  status: StatusLine;
}

export interface CaptionEngine {
  next(input: CaptionInput): CaptionOutput;
}

const holdMs = 2000;
const goneMs = 6000;
const seeMs = 2500;
const stillMs = 4000;
const sideThreshold = 0.2;
const closerRatio = 1.15;
const sizeWindowMs = 2000;

export function createCaptionEngine(): CaptionEngine {
  let presentSince: number | null = null;
  let lostAt: number | null = null;
  let sizes: { at: number; size: number }[] = [];
  let shown: TranslationKey | null = null;
  let shownAt = Number.NEGATIVE_INFINITY;

  function desire(input: CaptionInput): CaptionOutput {
    const { now } = input;
    if (!input.live || input.aimOpen) {
      presentSince = null;
      lostAt = null;
      sizes = [];
      return { key: null, status: 'asleep' };
    }

    if (input.present) {
      if (presentSince === null) presentSince = now;
      lostAt = null;
      sizes.push({ at: now, size: input.size });
      sizes = sizes.filter((sample) => now - sample.at <= sizeWindowMs + 500);
      const watchedMs = now - presentSince;
      const earlier = sizes.find((sample) => now - sample.at >= sizeWindowMs - 500);
      if (earlier && earlier.size > 0 && input.size > earlier.size * closerRatio) {
        return { key: 'caption.closer', status: 'watching' };
      }
      if (watchedMs < seeMs) return { key: 'caption.see', status: 'watching' };
      if (input.x < 0.5 - sideThreshold) return { key: 'caption.left', status: 'watching' };
      if (input.x > 0.5 + sideThreshold) return { key: 'caption.right', status: 'watching' };
      if (!input.moving && watchedMs >= stillMs) return { key: 'caption.still', status: 'watching' };
      return { key: 'caption.see', status: 'watching' };
    }

    if (presentSince !== null) {
      presentSince = null;
      lostAt = now;
      sizes = [];
    }
    if (lostAt !== null && now - lostAt < goneMs) return { key: 'caption.gone', status: 'watching' };
    lostAt = null;
    if (input.moving) return { key: 'caption.moved', status: 'stirring' };
    return { key: 'caption.quiet', status: 'asleep' };
  }

  function next(input: CaptionInput): CaptionOutput {
    const desired = desire(input);
    if (desired.key !== shown && (shown === null || desired.key === null || input.now - shownAt >= holdMs)) {
      shown = desired.key;
      shownAt = input.now;
    }
    return { key: shown, status: desired.status };
  }

  return { next };
}
