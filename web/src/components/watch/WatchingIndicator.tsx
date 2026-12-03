import { Eye, Square } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { t } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

interface WatchingIndicatorProps {
  floating?: boolean;
}

export function WatchingIndicator({ floating = false }: WatchingIndicatorProps) {
  const cameraKind = useZiziStore((state) => state.camera.kind);
  const stopWatching = useZiziStore((state) => state.stopWatching);
  const debugEnabled = useZiziStore((state) => state.debug.enabled);
  const rate = useZiziStore((state) => state.debug.inferenceRate);
  const motionLevel = useZiziStore((state) => state.motion.level);

  if (cameraKind !== 'starting' && cameraKind !== 'live') return null;

  const placement = floating ? 'fixed bottom-4 left-4 z-30 bg-night/90' : '';

  return (
    <section
      aria-label={t('watching.region')}
      className={`flex items-center gap-3 rounded-full border border-owl-disc-rim py-1.5 pl-4 pr-1.5 ${placement}`}
    >
      <Eye aria-hidden="true" className="size-5 text-owl-yellow" />
      <span className="text-sm">{t('watching.label')}</span>
      {debugEnabled && (
        <span className="font-mono text-xs text-night-green">
          {t('debug.rate')} {rate.toFixed(1)} /s, {t('debug.motion')} {motionLevel.toFixed(3)}
        </span>
      )}
      <Button compact icon={Square} onClick={stopWatching}>
        {t('watch.stop')}
      </Button>
    </section>
  );
}
