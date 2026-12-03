import en from '@/i18n/en.json';
import nd from '@/i18n/nd.json';
import sn from '@/i18n/sn.json';

export type TranslationKey = keyof typeof en;
export type Locale = 'en' | 'sn' | 'nd';
export type TranslationParams = Readonly<Record<string, string | number>>;

type Catalogue = Readonly<Record<TranslationKey, string>>;

const catalogues: Readonly<Record<Locale, Catalogue>> = { en, sn, nd };

const placeholder = 'TODO';

export function t(key: TranslationKey, params?: TranslationParams, locale: Locale = 'en'): string {
  const value = catalogues[locale][key];
  const text = value && value !== placeholder ? value : en[key];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match));
}
