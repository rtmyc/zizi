import { Link } from 'react-router';
import { t } from '@/i18n/t';

export function About() {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 p-6 text-center">
      <h1 className="text-3xl">{t('about.title')}</h1>
      <Link to="/">{t('common.home')}</Link>
    </main>
  );
}
