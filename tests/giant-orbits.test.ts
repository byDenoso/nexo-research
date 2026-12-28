import {describe, expect, it} from 'vitest';
import {giants, period, projectOrbit} from '../src/lib/giant-orbits';

describe('circular reference orbits',()=>{
  it('recovers the solar units and giant planet periods',()=>{
    expect(period(1)).toBe(1);
    expect(giants.map(g=>Math.round(period(g.a)))).toEqual([12,30,84,165]);
  });
  it('preserves length and returns after a full period at each inclination',()=>{
    for(const {a,phase} of giants) for(const tilt of [0,52,75]) {
      const start=projectOrbit(a,phase,0,tilt);
      const end=projectOrbit(a,phase,period(a),tilt);
      expect(Math.hypot(start.x,start.y,start.depth)).toBeCloseTo(a,10);
      for(const key of ['x','y','depth'] as const) expect(end[key]).toBeCloseTo(start[key],10);
    }
  });
});
