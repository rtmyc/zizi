import { Link } from 'react-router';
import { WatchingIndicator } from '@/components/watch/WatchingIndicator';
import { t } from '@/i18n/t';

interface PageHeaderProps {
  title: string;
}

export function PageHeader({ title }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 p-3 sm:p-4">
      <div data-owl-perch aria-hidden="true" className="h-14 w-[62px] shrink-0 sm:h-16 sm:w-[71px]" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl bg-night/85 px-4 py-2">
        <h1 className="font-serif text-2xl text-disc-grey">{title}</h1>
        <nav aria-label={t('nav.label')} className="ml-auto">
          <ul className="flex flex-wrap gap-4 text-sm">
            <li>
              <Link to="/">{t('nav.home')}</Link>
            </li>
            <li>
              <Link to="/watch">{t('nav.watch')}</Link>
            </li>
            <li>
              <Link to="/sightings">{t('nav.sightings')}</Link>
            </li>
            <li>
              <Link to="/about">{t('nav.about')}</Link>
            </li>
          </ul>
        </nav>
        <WatchingIndicator />
      </div>
    </header>
  );
}
