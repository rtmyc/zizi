import { Bug, Play, RotateCcw, Square } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { CrudeEyes } from '@/components/watch/CrudeEyes';
import { DebugOverlay } from '@/components/watch/DebugOverlay';
import type { CameraErrorCode } from '@/core/camera/cameraTypes';
import { t, type TranslationKey } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

const errorMessages: Record<CameraErrorCode, TranslationKey> = {
  'not-allowed': 'watch.error.not-allowed',
  'not-readable': 'watch.error.not-readable',
  'not-found': 'watch.error.not-found',
  overconstrained: 'watch.error.overconstrained',
  'insecure-context': 'watch.error.insecure-context',
  unknown: 'watch.error.unknown',
};

export function Watch() {
  const camera = useZiziStore((state) => state.camera);
  const debugEnabled = useZiziStore((state) => state.debug.enabled);
  const setDebug = useZiziStore((state) => state.setDebug);
  const startWatching = useZiziStore((state) => state.startWatching);
  const stopWatching = useZiziStore((state) => state.stopWatching);

  function start(): void {
    void startWatching();
  }

  const running = camera.kind === 'starting' || camera.kind === 'live';

  return (
    <main className="relative min-h-dvh overflow-hidden">
      {camera.kind === 'live' && <CrudeEyes />}
      <DebugOverlay />
      <div className="relative flex min-h-dvh flex-col items-center justify-end gap-4 p-6 text-center">
        <h1 className={camera.kind === 'live' ? 'sr-only' : 'text-3xl'}>{t('watch.title')}</h1>

        {camera.kind === 'idle' && (
          <>
            <p className="max-w-md">{t('watch.intro')}</p>
            <Button icon={Play} onClick={start}>
              {t('watch.start')}
            </Button>
          </>
        )}

        {camera.kind === 'starting' && <p role="status">{t('watch.starting')}</p>}

        {camera.kind === 'live' && (
          <p className="sr-only" role="status">
            {t('watch.live')}
          </p>
        )}

        {camera.kind === 'error' && (
          <>
            <p role="alert" className="max-w-md">
              {t(errorMessages[camera.code])}
            </p>
            {camera.code !== 'insecure-context' && (
              <Button icon={RotateCcw} onClick={start}>
                {t('watch.retry')}
              </Button>
            )}
          </>
        )}

        {running && (
          <div className="flex gap-3">
            <Button icon={Square} onClick={stopWatching}>
              {t('watch.stop')}
            </Button>
            <Button icon={Bug} pressed={debugEnabled} onClick={() => setDebug({ enabled: !debugEnabled })}>
              {t('watch.debug')}
            </Button>
          </div>
        )}

        {!running && <Link to="/">{t('common.home')}</Link>}
      </div>
    </main>
  );
}
