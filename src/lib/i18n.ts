import {recordCopy} from './record-copy.ts';
import type {Locale} from './locale-codes.ts';

export * from './locale-codes.ts';

export type Localized = {'pt-BR': string; en: string};
export const pick = (text: Localized, locale: Locale): string => recordCopy((locale === 'pt' ? text['pt-BR'] : text.en) || text.en || text['pt-BR']);

export const ROUTES = ['research', 'results', 'campaigns', 'publications', 'projects', 'methods', 'data', 'code', 'updates', 'about', 'contact'] as const;
export type Route = (typeof ROUTES)[number];
// Publications stay reachable from project pages; the menu lists campaigns instead.
export const NAV_ROUTES = ROUTES.filter(route => route !== 'publications');

export const fmtDate = (iso: string, locale: Locale): string =>
  new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : 'en-GB', {day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'}).format(new Date(iso));
