import {expect,it} from 'vitest';
import {counts,eclipsing,fields,number,receipts,topics,week,weekFile} from '../src/lib/astro-week.ts';
import {CAMPAIGNS} from '../src/lib/campaigns.ts';
import {resources} from '../src/lib/rows.ts';
import {findResources} from '../src/lib/search.ts';

it('distinguishes selected objects, MPC receipts and objects already known',()=>{
  expect(weekFile).toBe('/astrophysics-2026-12-25.json');
  expect(fields).toBe(364+201+314);
  expect(counts.tnos).toBe(49+9+8);
  expect(receipts).toBe(7);
  expect(week.tnos.mpc).toMatchObject({cfht:2,decam:5,matchedToKnownObject:1});
});
it('retains sample boundaries and denominators',()=>{
  expect(eclipsing).toBe(403+126+46);
  expect(counts.quadruples).toBe(575+519);
  expect(number(counts.quadruples,'pt')).toBe('1.094');
  expect(number(counts.quadruples,'en')).toBe('1,094');
  expect(Object.values(week.giants).filter(g=>typeof g==='object').map(g=>[g.dust,g.sample]))
    .toEqual([[41,1063],[1,1134],[4,3068]]);
  expect(counts['compact-red']).toBe(14);
  expect(week.compactRed.additionalSky.candidates).toBe(7);
});
it('exposes each aggregate once per index with searchable instruments and bilingual terms',()=>{
  const list=resources([]);
  for(const [i,id] of topics.entries()){
    expect(CAMPAIGNS.filter(c=>c.id===id)).toHaveLength(1);
    for(const query of [['MPC','CFHT','TNO'],['OGLE','quádruplos','quadruple'],['WISE','poeira','dust'],['JWST','vermelhas','red sources']][i]!) {
      expect(findResources(list,query).filter(row=>row.path==='/campaigns/'+id)).toHaveLength(1);
    }
  }
});
