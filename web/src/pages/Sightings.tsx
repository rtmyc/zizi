import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { t } from '@/i18n/t';

export function Sightings() {
  return (
    <>
      <PageHeader title={t('sightings.title')} />
      <main className="relative z-20 p-6">
        <Link to="/">{t('common.home')}</Link>
      </main>
    </>
  );
}
