import { useEffect, useState } from 'react';
import { createCaptionEngine, type CaptionOutput } from '@/components/watch/captionEngine';
import { t, type TranslationKey } from '@/i18n/t';
import { useZiziStore, type StatusLine } from '@/store/zizi';

const statusKeys: Record<StatusLine, TranslationKey> = {
  asleep: 'status.asleep',
  stirring: 'status.stirring',
  watching: 'status.watching',
  confirming: 'status.confirming',
  seen: 'status.seen',
  queued: 'status.queued',
};

const evaluateMs = 500;

export function OwlCaption() {
  const [view, setView] = useState<CaptionOutput>({ key: null, status: 'asleep' });
  const setStatusLine = useZiziStore((state) => state.setStatusLine);

  useEffect(() => {
    const engine = createCaptionEngine();
    let lastStatus: StatusLine | null = null;

    const evaluate = (): void => {
      const state = useZiziStore.getState();
      const output = engine.next({
        now: performance.now(),
        live: state.camera.kind === 'live',
        aimOpen: state.aimOpen,
        present: state.target.present,
        x: state.target.x,
        size: state.target.size,
        moving: state.motion.moving,
      });
      setView((previous) => (previous.key === output.key && previous.status === output.status ? previous : output));
      if (output.status !== lastStatus) {
        lastStatus = output.status;
        setStatusLine(output.status);
      }
    };

    evaluate();
    const timer = setInterval(evaluate, evaluateMs);
    return () => clearInterval(timer);
  }, [setStatusLine]);

  return (
    <div className="text-center">
      <p aria-live="polite" className="min-h-[1.2em] font-serif text-3xl italic text-disc-grey sm:text-4xl">
        {view.key ? t(view.key) : ''}
      </p>
      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-disc-grey/60">{t(statusKeys[view.status])}</p>
    </div>
  );
}
