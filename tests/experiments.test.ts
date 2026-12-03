import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {ageAtScale,comovingDistance,expansionPoint,hubble,LIGHT_KM_S,referenceModel,scaleAtAge} from '@/lib/expansion';
import {baoGrid,baoMarginal} from '@/lib/bao-grid';
import {BAO_LEVEL,baoDelta,evaluateProfile,makeBaoFootprint} from '@/lib/live-result-bao';

describe('physical quantities shared by the plots, scenes and exports',()=>{
  it('recovers the analytic Einstein–de Sitter distance and expansion',()=>{
    const model={...referenceModel,omegaM:1};
    for (const z of [0,.1,1,2]) {
      expect(hubble(z,model)).toBeCloseTo(70*(1+z)**1.5,10);
      expect(comovingDistance(z,model)).toBeCloseTo(2*LIGHT_KM_S/70*(1-1/Math.sqrt(1+z)),3);
    }
  });
  it('keeps cosmic age, lookback and displayed wavelength on the same clock',()=>{
    for(const a of [1/3,.5,2/3,1]){
      expect(scaleAtAge(ageAtScale(a))).toBeCloseTo(a,12);
      expect(expansionPoint(1/a-1,referenceModel).lookback).toBeCloseTo(ageAtScale(1)-ageAtScale(a),5);
    }
  });
  for(const cut of [false,true])it('3D heights reproduce both published 2D contours, posterior normalises; omit LRG2='+cut,()=>{
    const {best,rows}=baoGrid(cut);
    expect(baoDelta(best,best.h0,best.chiSquared)).toBe(0);
    for(const level of [68,95] as const){
      for(const p of makeBaoFootprint(147.5,cut,BAO_LEVEL[level])){
        expect(baoDelta(evaluateProfile(p.omegaM,147.5,cut),p.h0,best.chiSquared)).toBeCloseTo(BAO_LEVEL[level],6);
      }
    }
    expect(rows.flat().every(p=>p.delta>=0)).toBe(true);
    const density=baoMarginal(cut);
    expect(density.reduce((s,v,i)=>i?s+.001*(v.density+density[i-1]!.density):0,0)).toBeCloseTo(1,10);
    expect(density[0]!.density).toBeLessThan(1e-5);
    expect(density.at(-1)!.density).toBeLessThan(1e-5);
  });
});

describe('observed DESI residuals',()=>{
  it('recovers the independent isotropic datum and the DESI ordering',async()=>{
    const {baoResiduals}=await import('@/lib/bao-residuals');
    const rows=baoResiduals(referenceModel);
    expect(rows).toHaveLength(13);
    const first=rows[0]!,z=.295,dm=comovingDistance(z)/147.5,dh=LIGHT_KM_S/hubble(z,referenceModel)/147.5;
    expect(first.observable).toBe('DV');
    expect(first.standardized).toBeCloseTo((7.94167639-Math.cbrt(z*dm**2*dh))/Math.sqrt(.00578998687),10);
    expect(rows.find(p=>p.observable==='DH' && p.z===2.33)?.value).toBe(8.631545674846294);
    expect(rows.find(p=>p.observable==='DM' && p.z===2.33)?.value).toBe(38.988973961958784);
    // Off-diagonal DM,DH entries of the six public covariance blocks, in increasing redshift.
    const covariances=[-.0326062007,-.0237445646,-.0112938006,-.0290308418,-.195215562,-.0231395216];
    for(const cut of [false,true]){
      let chi2=first.standardized**2;
      covariances.forEach((cov,i)=>{
        const dm=rows[1+2*i]!,dh=rows[2+2*i]!;
        if(cut && dm.z===.706)return;
        const rho=cov/(dm.sigma*dh.sigma);
        chi2+=(dm.standardized**2+dh.standardized**2-2*rho*dm.standardized*dh.standardized)/(1-rho**2);
      });
      const profile=evaluateProfile(referenceModel.omegaM,147.5,cut);
      expect(Math.abs(chi2-baoDelta(profile,referenceModel.h0,0))).toBeLessThan(.0002);
    }
  });
});

describe('withdrawn Pantheon+ visualizations', () => {
  const assets = [
    ['pantheon-positions.csv', '78edff74af55271df965bdb7fb9e877eb49ac0f1de51484b82cb3b1a170e63ec'],
    ['images/pantheon-sky.svg', 'acfe43a45386704dbfb84240d4d9c5823750345e0add385e03d2ded648a31934'],
    ['images/pantheon-volume.jpg', '99562c885c14935a8262907367efb88e6758fb306d9b0722046780e0b1b95921'],
  ] as const;

  for (const [publicPath, digest] of assets) {
    it(`archives ${publicPath} outside the deployed public directory`, () => {
      expect(existsSync(new URL(`../public/${publicPath}`, import.meta.url))).toBe(false);
      const asset = new URL(`../data/archive/pantheon-legacy/${publicPath.split('/').at(-1)}`, import.meta.url);
      expect(createHash('sha256').update(readFileSync(asset)).digest('hex')).toBe(digest);
    });
  }
});
