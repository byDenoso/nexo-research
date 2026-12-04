import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {buildManifest, idOf, siteBuildDay} from '../src/lib/build.ts';
import {classify} from '../src/lib/classify.ts';
import {getFamilies} from '../src/lib/families.ts';
import {approval, approvals, manifest as manifestSchema, publication, publications, towerPublic, publicTestSummaries, publicTestSummary} from '../src/lib/schemas.ts';

const bytes = readFileSync('data/source/atlas-public.json');
const tower = towerPublic.parse(JSON.parse(bytes.toString('utf8')));

it('uses the publication day in São Paulo, not the UTC day or scientific record date', () => {
  expect(siteBuildDay(new Date('2026-11-30T01:59:59Z'))).toBe('2026-11-29');
  expect(siteBuildDay(new Date('2026-11-30T03:00:00Z'))).toBe('2026-11-30');
});

describe('manifest from the public Tower snapshot', () => {
  const manifest = buildManifest(tower, [], bytes);

  it('keeps one result per public test with stable, unique identifiers', () => {
    expect(manifest.results).toHaveLength(tower.tests.length);
    expect(new Set(manifest.results.map(item => item.id)).size).toBe(tower.tests.length);
    expect(manifest.results.every(item => item.slug === item.slugs.en && !/^t-[a-f0-9]{12}$/.test(item.slug))).toBe(true);
    expect(idOf(tower.tests[0]!.question)).toBe(manifest.results.find(item => item.question.en === tower.tests[0]!.question.en)?.id);
  });

  it('never promotes a result without an editorial approval', () => {
    expect(manifest.results.every(item => item.status === 'CANDIDATE' && item.statusSource === 'default')).toBe(true);
  });

  it('is valid against its own schema and records the snapshot hash', () => {
    expect(manifestSchema.safeParse(manifest).success).toBe(true);
    expect(manifest.generatedFrom.snapshotSha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('keeps missing publication dates as null instead of inventing one', () => {
    expect(manifest.results.filter(item => item.publishedAt === null).length).toBe(tower.tests.filter(test => test.published_at === null).length);
  });

  it('attaches a figure only when the Tower published one for the same question', () => {
    const withFigure = manifest.results.filter(item => item.figure).length;
    expect(withFigure).toBe(new Set(tower.visuals.map(visual => visual.subject.question.en)).size);
  });
});

describe('editorial approvals', () => {
  const first = buildManifest(tower, [], bytes).results[0]!;
  const record = {id: first.id, status: 'VALIDATED' as const, dataset: 'Example data set', dataVersion: 'v1'};

  it('raise the status of exactly the approved result', () => {
    const promoted = buildManifest(tower, approvals.parse([record]), bytes);
    expect(promoted.results.filter(item => item.status === 'VALIDATED').map(item => item.id)).toEqual([first.id]);
    expect(promoted.results.find(item => item.id === first.id)?.approval?.dataset).toBe('Example data set');
  });

  it('are rejected when they match no Tower test or repeat an identifier', () => {
    expect(() => buildManifest(tower, approvals.parse([{id: 'T-000000000000', status: 'TESTING'}]), bytes)).toThrow(/matches no Tower test/);
    expect(() => buildManifest(tower, approvals.parse([record, record]), bytes)).toThrow(/duplicate approval/);
  });

  it('validate identifiers, statuses, DOI, arXiv and https-only links', () => {
    expect(approval.safeParse({id: 'bad', status: 'VALIDATED'}).success).toBe(false);
    expect(approval.safeParse({...record, status: 'DONE'}).success).toBe(false);
    expect(approval.safeParse({...record, references: [{label: 'x', doi: 'not-a-doi'}]}).success).toBe(false);
    expect(approval.safeParse({...record, code: [{label: 'x', url: 'http://example.org'}]}).success).toBe(false);
    expect(approval.safeParse({...record, references: [{label: 'x', doi: '10.1000/xyz123', arxiv: '2401.01234'}]}).success).toBe(true);
  });
});

describe('publications', () => {
  const base = {id: 'example', title: 'T', authors: ['A'], abstract: {'pt-BR': 'a', en: 'a'}, topic: 'expansion', state: 'PREPRINT', date: '2026-01'};
  it('requires a DOI or a documented journal and editorial stage', () => {
    const paper = {...base, publicAuthorized: true};
    const editorial = {...paper, venue: 'Journal', editorialStage: {'pt-BR': 'Etapa confirmada pelo periódico.', en: 'Stage confirmed by the journal.'}};
    expect(publications.safeParse([paper]).success).toBe(false);
    for (const state of ['SUBMITTED', 'RETURNED', 'UNDER_REVIEW', 'WITHDRAWN']) {
      expect(publications.safeParse([{...paper, state}]).success).toBe(false);
      expect(publications.safeParse([{...editorial, state}]).success).toBe(true);
    }
    expect(publications.safeParse([{...paper, doi: '10.1000/example'}]).success).toBe(true);
    expect(publications.safeParse([{...paper, state: 'INTERNAL', doi: '10.1000/example'}]).success).toBe(false);
  });
  it('require explicit authorisation for public display', () => {
    expect(publication.safeParse(base).success).toBe(false);
    expect(publication.safeParse({...base, publicAuthorized: true}).success).toBe(true);
    expect(publication.safeParse({...base, publicAuthorized: true, doi: 'wrong'}).success).toBe(false);
  });
});

describe('research line classification', () => {
  it('maps keywords to lines and falls back to a neutral line', () => {
    expect(classify('Does DESI BAO prefer evolving dark energy?')).toContain('expansion');
    expect(classify('JWST little red dots selection')).toContain('galaxies');
    expect(classify('something unrelated')).toEqual(['reproducibility']);
  });
});

describe('explicitly public editorial summaries', () => {
  const entries = publicTestSummaries.parse(JSON.parse(readFileSync('data/curated/public-test-summaries.json', 'utf8')));
  const baseline = buildManifest(tower, [], bytes);
  const combined = buildManifest(tower, [], bytes, entries);
  it('adds five independent records while leaving the Tower evidence and counts unchanged', () => {
    expect(combined.generatedFrom).toEqual(baseline.generatedFrom);
    expect(combined.results.filter(item => !item.publicSource)).toEqual(baseline.results);
    expect(combined.catalogue).toEqual({tests: 174, supplements: 5, latestUpdate: '2026-11-27'});
    expect(getFamilies(combined.results)).toHaveLength(40);
    expect(combined.results.filter(item => item.publicSource).every(item => item.status === 'CANDIDATE' && item.publishedAt === null)).toBe(true);
  });
  it('uses hand-written slugs per language and refuses unknown or hash-like ones', () => {
    const id = idOf(entries[0]!.question);
    const named = buildManifest(tower, [], bytes, entries, {[id]: {pt: 'nome-legivel', en: 'readable-name'}});
    const item = named.results.find(result => result.id === id)!;
    expect(item.slug).toBe('readable-name');
    expect(item.slugs).toEqual({pt: 'nome-legivel', en: 'readable-name'});
    expect(named.results.filter(result => result.id !== id).every(result => result.slug === result.slugs.en && result.slugs.pt.length > 0)).toBe(true);
    expect(() => buildManifest(tower, [], bytes, entries, {'T-000000000000': {pt: 'a', en: 'b'}})).toThrow(/matches no record/);
    expect(() => buildManifest(tower, [], bytes, entries, {[id]: {pt: 'registro-05ae703af393', en: 'ok'}})).toThrow(/not a readable slug/);
  });
  it('rejects unauthorized, insecure, duplicated or promoted summaries', () => {
    const entry = entries[0]!;
    expect(publicTestSummary.safeParse({...entry, provenance: {...entry.provenance, publicAuthorized: false}}).success).toBe(false);
    expect(publicTestSummary.safeParse({...entry, provenance: {...entry.provenance, source: {...entry.provenance.source, url: 'http://example.org'}}}).success).toBe(false);
    expect(publicTestSummary.safeParse({...entry, status: 'PUBLISHED'}).success).toBe(false);
    expect(() => buildManifest(tower, [], bytes, [entry, entry])).toThrow(/duplicate test id/);
    expect(() => buildManifest(tower, [{id: idOf(entry.question), status: 'VALIDATED'}], bytes, [entry])).toThrow(/matches no Tower test/);
  });
});
