import {describe, expect, it} from 'vitest';
import {NextRequest} from 'next/server';
import {localeCookie, negotiateLocale} from '../src/lib/locale-preference';
import {proxy} from '../src/proxy';

describe('language negotiation', () => {
  it.each([
    ['pt-BR;q=0.1, en-US;q=0.9', 'en'],
    ['en;q=0.2, fr, pt-PT;q=0.8', 'pt'],
    ['es-ES, fr-FR;q=0.9, en-GB;q=0.8', 'en'],
    ['EN-gb;q=0.7, pt-BR;q=0.7', 'en'],
    ['pt;q=0, *;q=0.8', 'en'],
    ['en;q=0, *;q=1', 'pt'],
    ['en;q=bogus, pt-PT', 'pt'],
    ['de, fr-FR;q=0.8', 'pt'],
    [null, 'pt'],
  ])('matches %s to %s', (header, locale) => {
    expect(negotiateLocale(header)).toBe(locale);
  });

  it('uses an explicit choice and keeps the path, repeated parameters and cache isolation', () => {
    const url = 'https://example.test/results?q=H0&x=1&x=2';
    const response = proxy(new NextRequest(url, {headers: {cookie: localeCookie + '=pt', 'accept-language': 'en-US'}}));
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(url.replace('/results', '/pt/results'));
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(response.headers.get('vary')).toContain('Accept-Language');
    expect(response.headers.get('vary')).toContain('Cookie');
    expect(response.headers.has('set-cookie')).toBe(false);
  });

  it('serves an explicit URL independently of the saved or browser language', () => {
    const response = proxy(new NextRequest('https://example.test/en/research', {headers: {cookie: localeCookie + '=pt', 'accept-language': 'pt'}}));
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.has('vary')).toBe(false);
    expect(response.headers.has('set-cookie')).toBe(false);
  });
});
