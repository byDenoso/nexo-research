import type {Metadata} from 'next';
import {translatedPaths} from './navigation-redirects.ts';
import {BRAND_FULL_NAME} from './brand.ts';
import {HTML_LANG, LOCALES, OG_LOCALE, type Locale} from './locale-codes.ts';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nexoresearch.org';
export function href(locale: Locale, path = ''): string {
  const end = path.search(/[?#]/);
  const pathname = end === -1 ? path : path.slice(0, end);
  const translated = translatedPaths[pathname as keyof typeof translatedPaths];
  return `/${locale}${locale === 'en' && translated ? translated : pathname}${end === -1 ? '' : path.slice(end)}`;
}
export const datasetMentionId = (name: string): string => `dataset-${name.toLowerCase().replaceAll(' ', '-').replaceAll('+', '-plus')}`;

export function pageMeta(locale: Locale, path: string, title: string, description: string, paths?: Record<Locale, string>): Metadata {
  // A page whose URL differs by language passes one path per language.
  const at = (code: Locale) => paths?.[code] ?? path;
  const custom = /^\/(?:results\/(?:families\/)?|campaigns\/)[a-z0-9-]+$/.test(path);
  const image = SITE_URL + (custom ? '/share/' + locale + path + '.jpg' : '/opengraph-image');
  const languages = Object.fromEntries(LOCALES.map(code => [HTML_LANG[code], `${SITE_URL}${href(code, at(code))}`]));
  return {
    title, description,
    alternates: {canonical: `${SITE_URL}${href(locale, path)}`, languages: {...languages, 'x-default': `${SITE_URL}${href('pt', at('pt'))}`}},
    openGraph: {title, description, url: `${SITE_URL}${href(locale, path)}`, siteName: BRAND_FULL_NAME, locale: OG_LOCALE[locale], type: 'website', images: [{url: image, width: 1200, height: 630, alt: custom ? title : BRAND_FULL_NAME}]},
    twitter: {card: 'summary_large_image', title, description, images: [image]}
  };
}
