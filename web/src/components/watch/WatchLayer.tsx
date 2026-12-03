import { useLocation } from 'react-router';
import { ResumeNoticeRegion } from '@/components/watch/ResumeNoticeRegion';
import { WatchingIndicator } from '@/components/watch/WatchingIndicator';
import { t } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

const hiddenClass = 'pointer-events-none fixed bottom-0 right-0 size-px opacity-0';
const debugClass = 'pointer-events-none fixed inset-0 z-0 size-full object-cover';
const frameClass =
  'pointer-events-none fixed left-1/2 top-1/2 z-10 h-[55dvh] w-[min(92vw,34rem)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-night-green/40 object-cover transition-opacity duration-700 motion-reduce:transition-none';

export function WatchLayer() {
  const { pathname } = useLocation();
  const attachVideo = useZiziStore((state) => state.attachVideo);
  const mirrored = useZiziStore((state) => state.camera.kind === 'live' && state.camera.facing === 'user');
  const aimOpen = useZiziStore((state) => state.aimOpen);
  const debugEnabled = useZiziStore((state) => state.debug.enabled);

  const onWatch = pathname === '/watch';
  const shown = onWatch && (debugEnabled || aimOpen);

  let className = hiddenClass;
  if (onWatch) className = debugEnabled ? debugClass : `${frameClass} ${aimOpen ? 'opacity-100' : 'opacity-0'}`;

  return (
    <>
      <video
        ref={attachVideo}
        className={`${className} ${mirrored ? '-scale-x-100' : ''}`}
        playsInline
        muted
        autoPlay
        aria-hidden={!shown}
        aria-label={shown ? t('watch.videoLabel') : undefined}
      />
      <ResumeNoticeRegion />
      {pathname === '/' && <WatchingIndicator floating />}
    </>
  );
}
