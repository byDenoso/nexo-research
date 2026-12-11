import {describe,expect,it} from 'vitest';
import {fold,matches} from '@/lib/search';
import {plateSvg} from '@/lib/figure-plate';
import {pickPoint} from '@/components/experiments/observatory-pick';
import {pixelsPerMpc} from '@/components/experiments/observatory-scale';
import type {Selection} from '@/components/experiments/observatory-protocol';

describe('Public measurements and catalogue',()=>{
  it('supports bilingual physical terms without discarding signs',()=>{
    expect(matches(fold('Radiação cósmica de fundo, energia escura e H₀'),'dark energy CMB H0')).toBe(true);
    expect(fold('Ly-alpha Δχ²')).toBe(fold('Lyα delta chi2'));
    expect(matches(fold('Δχ² = −2.3'),'+2.3')).toBe(false);
  });
  it('exports unrounded metadata, signed bounds, escaped text and an explicit missing fit',()=>{
    const svg=plateSvg({locale:'pt',title:'<test>',source:'A & B',points:[
      {label:'a',value:-1.123456789,low:-2,high:0},{label:'b'}]},'https://nexoresearch.org/pt');
    expect(svg).toContain('A &amp; B');
    expect(svg).toContain('&lt;test&gt;');
    expect(svg).toContain('-1.123456789');
    expect(svg).toContain('Sem ajuste');
    expect(svg).toContain('[−2, 0]');
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    expect(svg.match(/<circle cx="[^"]+" cy="[^"]+" r="6"/g)).toHaveLength(1);
  });
});
describe('Orthographic picking',()=>{
  const camera={center:[10,20,30] as [number,number,number],width:1600,height:800,cssWidth:800,cssHeight:400,yaw:0,pitch:0,zoom:2};
  const layers=[new Float32Array([10,20,30,.2,110,20,30,.4]),new Float32Array([11,20,30,.3])];
  const selection:Selection={min:.1,max:.4,layers:[true,true]};
  it('matches the camera at high density and after a quarter turn',()=>{
    const offset=100*pixelsPerMpc(1600,800)*camera.zoom;
    expect(pickPoint(layers,selection,camera,.5+offset/1600,.5)?.redshift).toBeCloseTo(.4);
    expect(pickPoint(layers,selection,{...camera,yaw:Math.PI/2},.5,.5+offset/800)?.redshift).toBeCloseTo(.4);
  });
  it('ignores hidden layers, masked redshifts, empty sky and off-screen centres',()=>{
    expect(pickPoint(layers,selection,camera,.5,.5)?.layer).toBe(0);
    expect(pickPoint(layers,{...selection,layers:[false,true]},camera,.5,.5)?.layer).toBe(1);
    expect(pickPoint(layers,{...selection,min:.35},camera,.5,.5)).toBeNull();
    expect(pickPoint(layers,selection,camera,0,0)).toBeNull();
    expect(pickPoint(layers,selection,{...camera,center:[90000,0,0]},.5,.5,true)).toBeNull();
  });
});
