import { useLocation } from 'react-router';
import { ResumeNoticeRegion } from '@/components/watch/ResumeNoticeRegion';
import { WatchingIndicator } from '@/components/watch/WatchingIndicator';
import { t } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

export function WatchLayer() {
  const { pathname } = useLocation();
  const attachVideo = useZiziStore((state) => state.attachVideo);
  const mirrored = useZiziStore((state) => state.camera.kind === 'live' && state.camera.facing === 'user');
  const onWatch = pathname === '/watch';

  const visible = `fixed inset-0 size-full object-cover ${mirrored ? '-scale-x-100' : ''}`;
  const hidden = 'pointer-events-none fixed bottom-0 right-0 size-px opacity-0';

  return (
    <>
      <video
        ref={attachVideo}
        className={onWatch ? visible : hidden}
        playsInline
        muted
        autoPlay
        aria-hidden={!onWatch}
        aria-label={onWatch ? t('watch.videoLabel') : undefined}
      />
      <ResumeNoticeRegion />
      {!onWatch && <WatchingIndicator />}
    </>
  );
}
