import type {Locale} from './i18n.ts';
import {recordCopy} from './record-copy.ts';

export const scientificMinus = (number: string): string => number.replace(/^-/, '−');

// Presentational only. The Tower text and hashes remain byte-for-byte unchanged.
// Protect version-like and DOI/URL sequences with slash or letters after the number.
export function scientificText(text: string, locale: Locale): string {
  text = recordCopy(text);
  if (locale === 'en') return text;
  return text
    .replace(/(^|[\s=([{,])-(?=\d)/g, '$1−')
    .replace(/(?<![\w/])(\d+)\.(\d+)(?![\w/])/g, '$1,$2');
}

export function sameText(a: string, b: string): boolean {
  return a.replace(/\s+/g, ' ').trim().toLocaleLowerCase() === b.replace(/\s+/g, ' ').trim().toLocaleLowerCase();
}

// Repository revisions remain in the source record; the display uses its release name.
export const releaseLabel = (release: string): string => release.replace(/ @ [a-f0-9]{7,40}$/i, '');
