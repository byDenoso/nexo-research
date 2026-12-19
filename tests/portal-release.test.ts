import {createHash} from 'node:crypto';
import {it, expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {getResults, getPublications, currentMethod} from '../src/lib/data.ts';
import {getFamilies} from '../src/lib/families.ts';
import {toFamilyRows, resources} from '../src/lib/rows.ts';
import {pick} from '../src/lib/i18n.ts';
import {matches, findResources} from '../src/lib/search.ts';
import {projectPlane} from '../src/components/experiments/observatory-plane.ts';
import {pixelsPerMpc} from '../src/components/experiments/observatory-scale.ts';
import sky from '../public/observatory/provenance.json' with {type:'json'};

it('keeps corrections separate from historical source data',()=>{
  const item=getResults().find(r=>r.id==='T-05ae703af393')!;
  expect(item.method.en).toContain('constraints are held fixed');
  expect(currentMethod(item).en).toContain('in place of a CMB likelihood');
  expect(pick(currentMethod(item),'pt')).toContain('no lugar da likelihood de CMB');
});

it('finds campaigns and approved papers without inflating record counts',()=>{
  const index=resources(getPublications());
  for(const term of ['Hawking','hawking points','CMB Hawking','24908847'])
    expect(findResources(index,term).map(r=>r.path)).toContain('/campaigns/cmb-hawking');
  for(const term of ['degrau','brilho','brightness','calibration step'])
    expect(findResources(index,term).map(r=>r.path)).toContain('/campaigns/pantheon-step');
  expect(findResources(index,'19433374')[0]?.path).toBe('/publications#pantheon-transition');
  expect(findResources(index,'xyzzy')).toEqual([]);
  for (const locale of ['pt','en'] as const) {
    const rows=toFamilyRows(getFamilies(getResults()),locale);
    expect(rows.flatMap(r=>r.runs)).toHaveLength(getResults().length);
    const count=(term:string)=>rows.filter(r=>matches(r.haystack,term)).length;
    for (const [a,b] of [['H0','H₀'],['Andromeda','Andrômeda']] as const) {
      expect(count(a)).toBeGreaterThan(0);
      expect(count(a)).toBe(count(b));
    }
  }
});

it('projects both source catalogues at the documented initial scale',()=>{
  const counts=sky.parts.map(parts=>{
    const raw=Buffer.concat(parts.map(part=>readFileSync('public/observatory/'+part)));
    const data=projectPlane(new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4));
    let visible=0;
    const scale=pixelsPerMpc(1600,900);
    for(let j=0;j<data.length;j+=3) {
      const z=data[j+2]!;
      if (z>=.1-1e-7 && z<=.4+1e-7 && Math.abs(data[j]!)*scale<=800 && Math.abs(data[j+1]!)*scale<=450) visible++;
    }
    return visible;
  });
  expect(counts).toEqual([143633,941]);
});

it('indexes every bilingual download and keeps source dates separate from fit dates',()=>{
  const {records} = JSON.parse(readFileSync('public/records/index.json','utf8'));
  expect(records).toHaveLength(getResults().length);
  for (const item of getResults()) {
    const entry = records.find((r:{id:string})=>r.id === item.id);
    const file = readFileSync('public'+entry.file);
    expect(createHash('sha256').update(file).digest('hex')).toBe(entry.sha256);
    expect(JSON.parse(file.toString()).method).toEqual(currentMethod(item));
    expect(entry.pt).toBe('/pt/results/'+item.slugs.pt);
    expect(entry.en).toBe('/en/results/'+item.slugs.en);
    if (item.id === 'T-6b4cb4922cd0') {
      expect(entry.sourceDate).toBeTruthy();
      expect(entry.analysisDate).toBeNull();
      expect(entry.bundle).toContain('https://');
    }
    if (item.id === 'T-ce70afbc7d0f') {
      expect(entry.bundle).toBeNull();
      expect(entry.reference).toContain('https://');
    }
  }
});
