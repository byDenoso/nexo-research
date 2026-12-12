import {readFileSync} from 'node:fs';
import {expect, it} from 'vitest';
import {buildManifest} from '../src/lib/build.ts';
import {getFamilies} from '../src/lib/families.ts';
import {familyLab} from '../src/lib/laboratories.ts';
import {toFamilyRows} from '../src/lib/rows.ts';
import {runLabel} from '../src/lib/run-label.ts';
import {publicTestSummaries, towerPublic} from '../src/lib/schemas.ts';
import {fold, matches} from '../src/lib/search.ts';

const bytes = readFileSync('data/source/atlas-public.json');
const snapshot = towerPublic.parse(JSON.parse(bytes.toString()));
const summaries = publicTestSummaries.parse(JSON.parse(readFileSync('data/curated/public-test-summaries.json','utf8')));
const slugs = JSON.parse(readFileSync('data/curated/slugs.json','utf8'));
const {results} = buildManifest(snapshot, [], bytes, summaries, slugs);
const families = getFamilies(results);

it('retains every original measurement, axis, caption and limitation including both DESI panels', () => {
  const all = results.flatMap(row => [...(row.additionalFigures ?? []), ...(row.figure ? [row.figure] : [])]);
  expect(all.map(fig => fig.id).sort()).toEqual(snapshot.visuals.map(v => v.id).sort());
  for (const v of snapshot.visuals) {
    expect(all.find(fig => fig.id === v.id)).toMatchObject({
      caption:v.caption, limitations:v.limitations, x:v.plot.x, y:v.plot.y, series:v.plot.series, source:v.sources[0],
    });
  }
  const map = results.find(r => r.figure?.id === 'summary-c5ade784fdfd64792a7c-2');
  expect(map?.additionalFigures?.[0]?.id).toBe('summary-c5ade784fdfd64792a7c-1');
});

it('rejects duplicate or orphaned figure records', () => {
  const first = snapshot.visuals[0]!;
  expect(()=>buildManifest({...snapshot,visuals:[...snapshot.visuals,first]},[],bytes)).toThrow(/duplicate visual/);
  const orphan = {...first,subject:{...first.subject,question:{...first.subject.question,en:'unmatched'}}};
  expect(()=>buildManifest({...snapshot,visuals:[orphan]},[],bytes)).toThrow(/unmatched visual/);
});

it('matches symbols and surveys across languages without treating substrings as acronyms', () => {
  for (const variants of [['Ωₘ','Omega_m','Ωm'],['Δχ²','delta chi^2'],['w₀–wₐ','w0-wa'],['H₀','Hubble constant'],['supernovae','supernovas'],['Lyα','Ly-alpha']]) {
    expect(new Set(variants.map(fold)).size).toBe(1);
  }
  expect(matches(fold('impact interaction exact'), 'ACT')).toBe(false);
  expect(matches(fold('Planck × ACT DR6'),'act')).toBe(true);
  expect(fold('Δχ² −1')).not.toBe(fold('Δχ² 1'));
  for (const locale of ['pt','en'] as const) {
    const rows = toFamilyRows(families,locale);
    expect(rows.filter(row => matches(row.haystack,'ACT'))).toHaveLength(1);
    expect(rows.flatMap(row=>row.runs.map(r=>r.id)).sort()).toEqual(results.map(r=>r.id).sort());
  }
});

it('uses stable family keys for laboratory links and the original question to label a prior', () => {
  const labs = Object.fromEntries(families.map(f=>[f.slugs.en,familyLab(f)]));
  expect(labs['velocity-dependent-dark-matter-self-interaction']).toBe('rotacao');
  expect(labs['weak-lensing-mass-calibrations-in-erosita']).toBe('lentes');
  expect(labs['dynamical-dark-energy-and-high-l-planck']).toBe('cmb');
  const item = results.find(r=>r.id==='T-05ae703af393')!;
  for (const lang of ['pt','en'] as const) {
    const label = runLabel(item,lang);
    expect(label).toContain('DES-SN5YR');
    expect(label).toContain('Union3');
  }
});
