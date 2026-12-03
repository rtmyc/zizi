import { Link } from 'react-router';
import { t } from '@/i18n/t';

export function Landing() {
  return (
    <main className="relative z-20 flex min-h-dvh flex-col items-center justify-end gap-6 p-6 pb-10 text-center">
      <h1 className="font-serif text-4xl text-disc-grey sm:text-5xl">{t('landing.title')}</h1>
      <nav aria-label={t('nav.label')}>
        <ul className="flex flex-wrap justify-center gap-6">
          <li>
            <Link to="/watch">{t('landing.start')}</Link>
          </li>
          <li>
            <Link to="/about">{t('landing.about')}</Link>
          </li>
          <li>
            <Link to="/sightings">{t('landing.sightings')}</Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
