import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {idOf} from '../src/lib/build.ts';
import {getCatalogueIndex} from '../src/lib/catalogue-index.ts';
import {getResults} from '../src/lib/data.ts';
import {isPublicResult} from '../src/lib/public-catalogue.ts';
import {towerPublic} from '../src/lib/schemas.ts';

const raw = towerPublic.parse(JSON.parse(readFileSync('data/source/atlas-public.json', 'utf8')));
const download = towerPublic.parse(JSON.parse(readFileSync('public/atlas-public.json', 'utf8')));
const results = getResults();

describe('public catalogue visibility', () => {
  it('withholds records and figures in the downloadable catalogue as well as pages', () => {
    const allowed = new Set(raw.tests.filter(test => isPublicResult(idOf(test.question), test.question.en)).map(test => test.question.en));
    expect(raw.tests.length).toBeGreaterThan(allowed.size);
    expect(download.tests.map(test => test.question.en)).toEqual([...allowed]);
    expect(download.visuals.every(figure => allowed.has(figure.subject.question.en))).toBe(true);
    expect(results.every(result => isPublicResult(result.id, result.question.en))).toBe(true);
    expect(results.some(result => result.id === 'T-4d8348b7e64e')).toBe(false);
  });

  it('consolidates public questions without dropping variants or mixing unrelated classifications', () => {
    const indexed = getCatalogueIndex(results);
    const ids = indexed.flatMap(group => group.records.map(record => record.id)).sort();
    expect(ids).toEqual(results.map(record => record.id).sort());
    expect(indexed.length).toBeLessThanOrEqual(12);
    expect(results.find(result => result.id === 'T-f9a449cdf10f')?.lines).toEqual(['galaxies']);
    expect(results.some(result => result.lines.includes('anomalies'))).toBe(false);
  });
});
