import { Bug, Check, Crosshair, Play, RotateCcw, Square, SwitchCamera } from 'lucide-react';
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
  const aimOpen = useZiziStore((state) => state.aimOpen);
  const setAimOpen = useZiziStore((state) => state.setAimOpen);
  const debugEnabled = useZiziStore((state) => state.debug.enabled);
  const setDebug = useZiziStore((state) => state.setDebug);
  const startWatching = useZiziStore((state) => state.startWatching);
  const switchCamera = useZiziStore((state) => state.switchCamera);
  const stopWatching = useZiziStore((state) => state.stopWatching);

  function start(): void {
    void startWatching();
  }

  function switchFacing(): void {
    void switchCamera();
  }

  const live = camera.kind === 'live';
  const running = camera.kind === 'starting' || live;

  return (
    <main className="relative min-h-dvh overflow-hidden">
      {live && !aimOpen && <CrudeEyes />}
      <DebugOverlay />
      <div className="relative flex min-h-dvh flex-col items-center justify-end gap-4 p-6 text-center">
        <h1 className={live ? 'sr-only' : 'text-3xl'}>{t('watch.title')}</h1>

        {camera.kind === 'idle' && (
          <>
            <p className="max-w-md">{t('watch.intro')}</p>
            <Button icon={Play} onClick={start}>
              {t('watch.start')}
            </Button>
          </>
        )}

        {camera.kind === 'starting' && <p role="status">{t('watch.starting')}</p>}

        {live && (
          <p className="sr-only" role="status">
            {t('watch.live')}
          </p>
        )}

        {live && aimOpen && (
          <>
            <p className="max-w-md">{t('watch.aim.prompt')}</p>
            <Button icon={Check} onClick={() => setAimOpen(false)}>
              {t('watch.aim.done')}
            </Button>
          </>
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
          <div className="flex flex-wrap justify-center gap-3">
            <Button icon={Square} onClick={stopWatching}>
              {t('watch.stop')}
            </Button>
            <Button icon={SwitchCamera} onClick={switchFacing}>
              {t('watch.switch')}
            </Button>
            {!aimOpen && (
              <Button icon={Crosshair} onClick={() => setAimOpen(true)}>
                {t('watch.aim.open')}
              </Button>
            )}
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
