import { Link } from 'react-router';
import { t } from '@/i18n/t';

export function Landing() {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 p-6 text-center">
      <h1 className="text-3xl">{t('landing.title')}</h1>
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
