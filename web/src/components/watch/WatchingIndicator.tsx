import { Eye, Square } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { t } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

export function WatchingIndicator() {
  const cameraKind = useZiziStore((state) => state.camera.kind);
  const stopWatching = useZiziStore((state) => state.stopWatching);
  const debugEnabled = useZiziStore((state) => state.debug.enabled);
  const rate = useZiziStore((state) => state.debug.inferenceRate);
  const motionLevel = useZiziStore((state) => state.motion.level);

  if (cameraKind !== 'starting' && cameraKind !== 'live') return null;

  return (
    <section
      aria-label={t('watching.region')}
      className="fixed bottom-4 left-4 z-20 flex items-center gap-3 rounded-full border border-night-green/60 bg-night/90 py-2 pl-4 pr-2"
    >
      <Eye aria-hidden="true" className="size-5 text-night-green" />
      <span>{t('watching.label')}</span>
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
