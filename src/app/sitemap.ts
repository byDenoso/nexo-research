import type {MetadataRoute} from 'next';
import {CAMPAIGNS} from '@/lib/campaigns';
import {getManifest, getPageDates, getResults} from '@/lib/data';
import {getFamilies, pathSlug} from '@/lib/families';
import {LOCALES, ROUTES, type Locale} from '@/lib/i18n';
import {LINES} from '@/lib/schemas';
import {href, SITE_URL} from '@/lib/seo';

// Routes whose content also changes when the scientific snapshot changes.
const DATA_DRIVEN = new Set(['', '/research', '/results', '/data', '/updates']);
const later = (a: string, b: string): string => (a > b ? a : b);

export default function sitemap(): MetadataRoute.Sitemap {
  const snapshot = getManifest().catalogue.latestUpdate;
  const editorial = getPageDates();
  // Editorial pages carry the date of their last revision; family pages the date of their
  // latest record. The snapshot date only raises pages that actually render snapshot data.
  const pages = ['', ...ROUTES.map(route => `/${route}`), '/resultado-vivo', '/autor', '/conhecimento', '/observatorio', ...LINES.map(line => '/research/' + line)].map(path => {
    const revised = `${editorial[path] ?? editorial['']}T00:00:00.000Z`;
    return {path, lastModified: DATA_DRIVEN.has(path) ? later(revised, snapshot) : revised};
  });
  // A family with a hand-written slug has a different path in each language.
  const families = getFamilies(getResults()).map(family => ({path: (code: Locale) => '/results/families/' + pathSlug(family, code), lastModified: later(family.updatedAt, editorial['/results']!)}));
  const campaigns = CAMPAIGNS.map(c => ({path: () => '/campaigns/'+c.id, lastModified: editorial['/campaigns']!}));
  const results = getResults().map(item => ({path: (code: Locale) => '/results/' + pathSlug(item,code), lastModified: later(item.updatedAt, editorial['/results']!)}));
  const entries = [...campaigns, ...results, ...pages.map(page => ({...page, path: () => page.path})), ...families];
  return LOCALES.flatMap(locale => entries.map(({path, lastModified}) => ({
    url: SITE_URL + href(locale, path(locale)), lastModified: new Date(lastModified),
    alternates: {languages: Object.fromEntries(LOCALES.map(code => [code === 'pt' ? 'pt-BR' : 'en', SITE_URL + href(code, path(code))]))}
  })));
}
