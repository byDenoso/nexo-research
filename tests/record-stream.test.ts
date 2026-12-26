import {expect,it} from 'vitest';
import {getResults} from '../src/lib/data.ts';
import {recordStream} from '../src/lib/record-stream.ts';
import observed from '../public/observations-2026-12-25.json' with {type:'json'};

it('renders the public archive in date order, once per record in either language',()=>{
  for(const locale of ['pt','en'] as const){
    const rows=recordStream(locale);
    expect(rows.length).toBe(getResults().length);
    expect(new Set(rows.map(row=>row.slug))).toEqual(new Set(getResults().map(item=>item.slugs[locale])));
    expect(rows.every((row,i)=>row.title&&row.text&&(!i||row.iso<=rows[i-1]!.iso))).toBe(true);
  }
});

it('preserves denominators, simultaneous intervals and previously matched transits',()=>{
  const {grb,transits,eclipses,lithium}=observed;
  expect([grb.tested,grb.coverage,grb.matches.length,grb.controlMatches,grb.controls,grb.robustAtThreePercent]).toEqual([23,22,6,0,45,3]);
  for(const point of grb.matches){
    expect(point.low).toBeLessThan(point.excess);
    expect(point.high).toBeGreaterThan(point.excess);
    expect(point.high).toBeLessThanOrEqual(30);
  }
  expect([transits.systems,transits.periodMatches,transits.previouslyListed]).toEqual([57,34,29]);
  expect([eclipses.pairs,eclipses.oppositeDelays]).toEqual([49,7]);
  expect([lithium.rapidNoCloseCompanionDetected,lithium.rapidCloseBinary,lithium.comparisonGiants]).toEqual([[22,91],[1,100],[4,285]]);
});
