import {expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {appearance,attitude,basis,families,radius} from '../src/lib/local-galaxy-model';
import {galaxies,projection,views} from '../src/lib/nearby';

it('keeps the original 129 LVDB records byte for byte, plus the existing MW reference',()=>{
  const bytes=readFileSync('public/observatory/sky/local.json');
  expect(createHash('sha256').update(bytes).digest('hex')).toBe('6a386e3ea4cc8fdf372857aafbcd913a68afb1371c44f9c7e53e7031e1cd0cf4');
  const snapshot=JSON.stringify(galaxies);
  const counts:Record<string,number>={};
  for(const p of galaxies){
    const kind=appearance(p);
    counts[kind]=(counts[kind]??0)+1;
    if(!p.real||!p.confirmed)expect(kind).toBe('open');
    if(kind!=='open'&&kind!=='neutral')attitude(p.key,kind,projection(views.group,false));
  }
  expect(counts).toEqual({spiral:3,spheroid:94,elliptical:4,irregular:7,transition:6,open:16});
  expect(JSON.stringify(galaxies)).toBe(snapshot);
  expect(appearance({...galaxies[0]!,key:'future-untyped-galaxy'})).toBe('neutral');
});

it('changes apparent inclination under rotation without moving the centre',()=>{
  for(const key of ['mw','m_031','m_033']){
    const {a,b,n}=basis(key);
    expect([a,b,n].every(v=>Math.abs(Math.hypot(...v)-1)<1e-12)).toBe(true);
    // A sightline along the synthetic normal sees a face; along the major axis sees an edge.
    const identity=(v:number[])=>({u:v[0]!,v:v[1]!,depth:v[2]!});
    const face=attitude(key,'spiral',v=>({...identity(v),depth:v.reduce((s,x,i)=>s+x*n[i]!,0)}));
    const edge=attitude(key,'spiral',v=>({...identity(v),depth:v.reduce((s,x,i)=>s+x*a[i]!,0)}));
    expect(face.ratio).toBeCloseTo(1,10);expect(edge.ratio).toBeCloseTo(.1,10);
  }
  for(const f of families)expect(radius(f,8,true)).toBeGreaterThan(radius(f,1,true));
});

it('uses transparent, graded textures rather than filled discs',async()=>{
  for(const f of families){
    const {data,info}=await sharp('public/imagery/local-group/'+f+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
    let opaque=0, graded=0;
    for(let i=3;i<data.length;i+=4){if(data[i]!>247)opaque++;if(data[i]!>7&&data[i]!<228)graded++}
    expect(opaque/(info.width*info.height)).toBeLessThan(.12);
    expect(graded/(info.width*info.height)).toBeGreaterThan(.22);
    expect(data[3]).toBe(0);
  }
});
