import { formatClock } from '@/i18n/format';
import { t } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

const shortGapMs = 60_000;

export function ResumeNoticeRegion() {
  const notice = useZiziStore((state) => state.resumeNotice);

  let message = '';
  if (notice) {
    const gapMs = notice.toMs - notice.fromMs;
    const seconds = Math.max(1, Math.round(gapMs / 1000));
    if (gapMs >= shortGapMs) {
      message = t('watch.resumed', { from: formatClock(notice.fromMs), to: formatClock(notice.toMs) });
    } else {
      message = seconds === 1 ? t('watch.resumedOne') : t('watch.resumedShort', { seconds });
    }
  }

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 top-4 z-30 flex justify-center">
      {notice && (
        <p className="max-w-md rounded-lg border border-night-green/60 bg-night/90 p-3 text-center">{message}</p>
      )}
    </div>
  );
}
