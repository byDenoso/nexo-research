import {getResult} from './data';
import {pathSlug} from './families';
import type {Locale} from './i18n';
import {href, SITE_URL} from './seo';

export function updateLink(url: string | undefined, locale: Locale): string | undefined {
  if (!url) return undefined;
  const source = new URL(url);
  if (source.hostname !== 'nexoresearch.org' && source.origin !== new URL(SITE_URL).origin) return url;
  if (/^\/(pt|en)$/.test(source.pathname)) return SITE_URL + href(locale) + source.search + source.hash;
  if (/^\/(pt|en)\/results$/.test(source.pathname)) return SITE_URL + href(locale,'/results') + source.search + source.hash;
  const result = source.pathname.match(/^\/(?:pt|en)\/results\/([^/]+)$/);
  if (!result?.[1]) return url;
  const item = getResult(result[1]);
  return item ? SITE_URL + href(locale, '/results/' + pathSlug(item, locale)) + source.search + source.hash : undefined;
}
