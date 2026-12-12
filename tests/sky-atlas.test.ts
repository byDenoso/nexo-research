import {expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import series from '../public/observatory/sky/spectra.json';
import sources from '../public/observatory/sky/sources.json';
import {bands,instruments,skyPosition,spectra} from '../src/lib/sky-atlas';
import {byKey,cells,fields,frame,galaxies,members,origin,projection,views} from '../src/lib/nearby';

it('registers the equatorial fields north up and east to the left',()=>{
  expect(skyPosition(.5,.5).dec).toBeCloseTo(-50,8);
  expect(skyPosition(.5,.5).ra).toBeCloseTo(15,8);
  // Independent TAN inverse from astropy WCS at the corner pixel centre.
  const nw=skyPosition(.5/720,.5/540);
  expect(nw.ra).toBeCloseTo(23.462837326972938,6);
  expect(nw.dec).toBeCloseTo(-45.20388496431418,6);
  for (const [path,hash] of Object.entries(sources.outputs_sha256)) {
    const file=readFileSync('public/observatory/sky/'+path);
    expect(createHash('sha256').update(file).digest('hex')).toBe(hash);
    if (path.endsWith('png'))expect([file.readUInt32BE(16),file.readUInt32BE(20)]).toEqual([720,540]);
  }
});

it('retains all LAMBDA band powers, asymmetric errors and negative TE',()=>{
  expect(spectra.map(p=>instruments.map(n=>series[p][n].length))).toEqual([[111,42,52],[94,47,72],[94,47,72]]);
  expect(bands(series.TT)[0]).toEqual({instrument:'Planck',ell:2,power:225.895,minus:132.369,plus:533.062});
  expect(bands(series.TE)).toContainEqual({instrument:'SPT',ell:3974.6,power:-.11,minus:.13,plus:.13});
  for (const p of spectra)for(const b of bands(series[p])){
    expect(b.minus).toBeGreaterThan(0);
    expect(b.plus).toBeGreaterThan(0);
  }
});

it('preserves uncertain LVDB systems, references and the adopted M31 satellite distance',()=>{
  expect(galaxies.length).toBe(130);
  expect(byKey.size).toBe(130);
  expect(members('mw',true).filter(p=>p!==origin)).toHaveLength(71);
  expect(members('mw',false).filter(p=>p!==origin)).toHaveLength(57);
  expect(members('m31',true)).toHaveLength(45);
  expect(members('group',false)).toHaveLength(114);
  expect(byKey.get('smc')?.host).toBe('lmc');
  expect(galaxies.find(p=>p.adopted)?.name).toBe('Andromeda XXXVI');
  expect(Math.hypot(...byKey.get('lmc')!.xyz)).toBeCloseTo(49.08,1);
  expect(Math.hypot(...byKey.get('m_031')!.xyz)).toBeCloseTo(780.19,1);
  for(const p of galaxies.filter(p=>p!==origin)) {
    expect(p.ref||p.adopted).toBeTruthy();
    // Invert the Galactocentric translation. Norm is invariant under rotation.
    expect(Math.hypot(p.xyz[0]!+Math.sqrt(8.122**2-.0208**2),p.xyz[1]!,p.xyz[2]!-.0208)).toBeCloseTo(p.distance,3);
  }
});

it('preserves orthographic distances, keeps every initial point on screen and separates CF4 cells',()=>{
  expect(new Set(cells.map(p=>p.join())).size).toBe(4079);
  expect(cells).toContainEqual([0,0,0]);
  for(const field of fields)for(const [w,h] of [[280,340],[810,485]] as const){
    const project=projection(views[field],w<h);
    const cloud=field==='laniakea'?cells:members(field,true).map(p=>p.xyz);
    const {position}=frame(cloud.map(project),w,h,1,project(origin.xyz));
    for (const p of cloud){
      const t=project(p),q=position(t);
      if(Math.abs(Math.hypot(t.u,t.v,t.depth)-Math.hypot(...p))>1e-7||q.x<0||q.x>w||q.y<0||q.y>h)
        throw new Error('Clipped or distorted '+field+' '+p.join());
    }
  }
});
