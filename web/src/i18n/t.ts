import en from '@/i18n/en.json';
import nd from '@/i18n/nd.json';
import sn from '@/i18n/sn.json';

export type TranslationKey = keyof typeof en;
export type Locale = 'en' | 'sn' | 'nd';

type Catalogue = Readonly<Record<TranslationKey, string>>;

const catalogues: Readonly<Record<Locale, Catalogue>> = { en, sn, nd };

const placeholder = 'TODO';

export function t(key: TranslationKey, locale: Locale = 'en'): string {
  const value = catalogues[locale][key];
  return value && value !== placeholder ? value : en[key];
}
