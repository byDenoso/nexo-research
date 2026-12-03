import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {recordCopy} from '../src/lib/record-copy.ts';
import {pick} from '../src/lib/i18n.ts';

const originals = ['data/source/atlas-public.json', 'data/curated/public-test-summaries.json']
  .map(path => JSON.parse(readFileSync(path, 'utf8')));
const overrides: Array<{before: string; after: string; paths: string[]}> = JSON.parse(readFileSync('data/curated/record-copy.json', 'utf8'));
const collect = (value: unknown): string[] => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(collect) : [];
const numericTokens = (value: string) => value.match(/[0-9]+|[⁰¹²³⁴⁵⁶⁷⁸⁹]+|[₀₁₂₃₄₅₆₇₈₉]+/g) ?? [];

describe('public editorial copy', () => {
  it('maps exact source strings without changing their numerical tokens', () => {
    const sourceStrings = new Set(collect(originals));
    expect(new Set(overrides.map(item => item.before)).size).toBe(overrides.length);
    for (const {before, after, paths} of overrides) {
      expect(sourceStrings.has(before), paths[0]).toBe(true);
      expect(after.trim().length, paths[0]).toBeGreaterThan(0);
      expect(numericTokens(after), paths[0]).toEqual(numericTokens(before));
      expect(recordCopy(before)).toBe(after);
    }
  });

  it('leaves unedited strings unchanged and applies the editorial layer at presentation', () => {
    expect(recordCopy('Planck 2018')).toBe('Planck 2018');
    const {before, after} = overrides[0]!;
    expect(pick({'pt-BR': before, en: 'Planck 2018'}, 'pt')).toBe(after);
    expect(pick({'pt-BR': before, en: 'Planck 2018'}, 'en')).toBe('Planck 2018');
  });
});
