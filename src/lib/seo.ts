import type {Metadata} from 'next';
import {translatedPaths} from './navigation-redirects.ts';
import {BRAND_FULL_NAME, BRAND_NAME, BRAND_SIGNATURE} from './brand.ts';
import {HTML_LANG, LOCALES, OG_LOCALE, type Locale} from './locale-codes.ts';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nexoresearch.org').replace(/\/+$/, '');

export const institutionDescription: Record<Locale, string> = {
  pt: 'Instituto independente de pesquisa em astronomia, astrofísica e cosmologia, fundado por Dener Pereira em Barra Mansa, RJ. Dados públicos e ciência aberta.',
  en: 'Independent research institute in astronomy, astrophysics and cosmology, founded by Dener Pereira in Barra Mansa, Brazil. Public data and open science.'
};

export function institutionGraph(locale: Locale, profile: {name: string; orcid?: string | null; email?: string | null}) {
  const site = SITE_URL + '/#site';
  const institute = SITE_URL + '/#institute';
  const director = SITE_URL + '/#director';
  const alternateName = ['NEXO', 'NEXO Research', BRAND_SIGNATURE];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {'@type': 'WebSite', '@id': site, name: BRAND_NAME, alternateName, url: SITE_URL + '/', publisher: {'@id': institute}, inLanguage: LOCALES.map(code => HTML_LANG[code]), description: institutionDescription[locale]},
      {'@type': ['Organization', 'ResearchOrganization'], '@id': institute, name: BRAND_NAME, alternateName, url: SITE_URL + '/', description: institutionDescription[locale], logo: {'@type': 'ImageObject', url: SITE_URL + '/brand/nexo-mark.png', width: 512, height: 512}, founder: {'@id': director}, address: {'@type': 'PostalAddress', addressLocality: 'Barra Mansa', addressRegion: 'RJ', addressCountry: 'BR'}, ...(profile.email ? {email: profile.email} : {})},
      {'@type': 'Person', '@id': director, name: profile.name, affiliation: {'@id': institute}, ...(profile.orcid ? {sameAs: ['https://orcid.org/' + profile.orcid]} : {})}
    ]
  };
}
export function href(locale: Locale, path = ''): string {
  const end = path.search(/[?#]/);
  const pathname = end === -1 ? path : path.slice(0, end);
  const translated = translatedPaths[pathname as keyof typeof translatedPaths];
  return `/${locale}${locale === 'en' && translated ? translated : pathname}${end === -1 ? '' : path.slice(end)}`;
}
export function localizedAlternates(path: (code: Locale) => string) {
  return {...Object.fromEntries(LOCALES.map(code => [HTML_LANG[code], SITE_URL + href(code, path(code))])), 'x-default': SITE_URL + href('pt', path('pt'))};
}
export const datasetMentionId = (name: string): string => `dataset-${name.toLowerCase().replaceAll(' ', '-').replaceAll('+', '-plus')}`;

export function pageMeta(locale: Locale, path: string, title: string, description: string, paths?: Record<Locale, string>): Metadata {
  // A page whose URL differs by language passes one path per language.
  const at = (code: Locale) => paths?.[code] ?? path;
  const custom = /^\/(?:results\/(?:families\/)?|campaigns\/)[a-z0-9-]+$/.test(path);
  const image = SITE_URL + (custom ? '/share/' + locale + path + '.jpg' : '/opengraph-image');
  const languages = localizedAlternates(at);
  return {
    title, description,
    alternates: {canonical: `${SITE_URL}${href(locale, path)}`, languages},
    openGraph: {title, description, url: `${SITE_URL}${href(locale, path)}`, siteName: BRAND_NAME, locale: OG_LOCALE[locale], type: 'website', images: [{url: image, width: 1200, height: 630, alt: custom ? title : BRAND_FULL_NAME}]},
    twitter: {card: 'summary_large_image', title, description, images: [image]}
  };
}
