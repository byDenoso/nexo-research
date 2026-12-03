import {getCatalogueGroups} from './catalogue-index.ts';
import {getFamilies} from './families.ts';
import type {Result} from './schemas.ts';

export function cataloguePaths(results: Result[]) {
  const redirects: {source: string; destination: string; permanent: boolean}[] = [];
  const translations: {pt: string; en: string}[] = [];
  const families = getFamilies(results);

  function add(prefix: string, slugs: {pt: string; en: string}, aliases: string[]) {
    translations.push({pt: prefix + slugs.pt, en: prefix + slugs.en});
    for (const locale of ['pt', 'en'] as const) {
      const other = locale === 'pt' ? 'en' : 'pt';
      const destination = '/' + locale + prefix + slugs[locale];
      for (const name of new Set([...aliases, slugs[other]])) {
        if (name === slugs[locale]) continue;
        redirects.push({source: '/' + locale + prefix + name, destination, permanent: true});
      }
    }
  }

  for (const result of results) add('/results/', result.slugs, [result.id.toLowerCase()]);
  for (const family of families) {
    const legacy = family.records.length === 1 ? [family.records[0]!.id.toLowerCase()] : [];
    add('/results/families/', family.slugs, legacy);
  }
  for (const group of getCatalogueGroups(results)) add('/results/families/', group.slugs, []);
  return {redirects, translations};
}
