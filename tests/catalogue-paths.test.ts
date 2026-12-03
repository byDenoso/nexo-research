import {describe, expect, it} from 'vitest';
import {cataloguePaths} from '../src/lib/catalogue-paths.ts';
import {getResults} from '../src/lib/data.ts';
import {getCatalogueGroups} from '../src/lib/catalogue-index.ts';
import {getFamilies} from '../src/lib/families.ts';

const results = getResults();
const {redirects, translations} = cataloguePaths(results);
const destinations = new Set(translations.flatMap(entry => ['/pt' + entry.pt, '/en' + entry.en]));

describe('public result and family addresses', () => {
  it('has one translated, readable address for every record and family', () => {
    expect(translations).toHaveLength(results.length + getFamilies(results).length + getCatalogueGroups(results).length);
    expect(destinations.size).toBe(translations.length * 2);
    for (const path of destinations) expect(path).not.toMatch(/t-[0-9a-f]{12}/i);
  });

  it('redirects each known alias directly to the canonical version', () => {
    const old = new Map(redirects.map(route => [route.source, route.destination]));
    expect(old.size).toBe(redirects.length);
    for (const route of redirects) {
      expect(route.permanent).toBe(true);
      expect(destinations.has(route.destination)).toBe(true);
      expect(old.has(route.destination)).toBe(false);
    }
    for (const item of results) {
      for (const lang of ['pt', 'en'] as const) {
        expect(old.get('/' + lang + '/results/' + item.id.toLowerCase())).toBe('/' + lang + '/results/' + item.slugs[lang]);
      }
    }
  });
});
