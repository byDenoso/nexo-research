// Shared by navigation and metadata without importing the catalogue copy.
export const LOCALES = ['pt', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'pt';
export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);
export const HTML_LANG: Record<Locale, string> = {pt: 'pt-BR', en: 'en'};
export const OG_LOCALE: Record<Locale, string> = {pt: 'pt_BR', en: 'en_US'};
