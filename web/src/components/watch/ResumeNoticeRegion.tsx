import { formatClock } from '@/i18n/format';
import { t } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

export function ResumeNoticeRegion() {
  const notice = useZiziStore((state) => state.resumeNotice);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 top-4 z-30 flex justify-center">
      {notice && (
        <p className="max-w-md rounded-lg border border-night-green/60 bg-night/90 p-3 text-center">
          {t('watch.resumed', { from: formatClock(notice.fromMs), to: formatClock(notice.toMs) })}
        </p>
      )}
    </div>
  );
}
