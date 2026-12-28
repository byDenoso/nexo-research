import {describe, expect, it} from 'vitest';
import {institutionDescription, institutionGraph, localizedAlternates, pageMeta, SITE_URL} from '../src/lib/seo';
import {BRAND_NAME} from '../src/lib/brand';
import {readFileSync} from 'node:fs';

describe('institutional identity in search', () => {
  for (const locale of ['pt', 'en'] as const) {
    it(`keeps distinct canonical URLs and the shared organization identity (${locale})`, () => {
      const home = pageMeta(locale, '', BRAND_NAME, institutionDescription[locale]);
      expect(home.title).toBe(BRAND_NAME);
      expect(home.description).toMatch(/(astronomia|astronomy).*(astrofísica|astrophysics).*(cosmologia|cosmology)/i);
      expect(home.description).toContain('Dener Pereira');
      expect(home.alternates?.canonical).toBe(`${SITE_URL}/${locale}`);
      expect(home.alternates?.languages).toEqual(localizedAlternates(() => ''));
      const detail = pageMeta(locale, '/about', 'Institute', 'Details');
      expect(detail.alternates?.canonical).toBe(`${SITE_URL}/${locale}/about`);
      expect(detail.openGraph?.siteName).toBe(BRAND_NAME);
      const graph = institutionGraph(locale, {name: 'Dener Pereira', orcid: '0009-0005-0076-9797', email: 'dener@nexoresearch.org'});
      expect(graph['@graph'][0]).toMatchObject({name: BRAND_NAME, url: SITE_URL + '/', alternateName: expect.arrayContaining(['NEXO'])});
      expect(graph['@graph'][1]).toMatchObject({name: BRAND_NAME, description: institutionDescription[locale], address: {addressLocality: 'Barra Mansa', addressCountry: 'BR'}, logo: {width: 512, height: 512}});
      expect(graph['@graph'][2]).toMatchObject({name: 'Dener Pereira'});
    });
  }
  it('uses an actual square 512 pixel institutional logo', () => {
    const logo = readFileSync('public/brand/nexo-mark.png');
    expect(logo.subarray(1, 4).toString()).toBe('PNG');
    expect(logo.readUInt32BE(16)).toBe(512);
    expect(logo.readUInt32BE(20)).toBe(512);
  });
  it('keeps translated page URLs aligned across hreflang and x-default', () => {
    expect(localizedAlternates(() => '/autor')).toEqual({'pt-BR': SITE_URL + '/pt/autor', en: SITE_URL + '/en/author', 'x-default': SITE_URL + '/pt/autor'});
  });
});
