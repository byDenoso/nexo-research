import tags from './local-galaxy-types.json';
import type {Galaxy, Screen} from './nearby';

// Independent visual metadata only; never replace a coordinate, error or membership flag.
const types:Record<string,string> = tags;
export const typeSource='https://github.com/apace7/local_volume_database/tree/v1.1.3/data_input';
export const families=['spiral','spheroid','elliptical','irregular','transition'] as const;
export type Family=typeof families[number];
export type Appearance=Family|'open'|'neutral';
export function appearance(p:Galaxy):Appearance {
  if(!p.real||!p.confirmed) return 'open';
  // Two familiar spiral landmarks; the synthetic Sun/Galactic-centre row has no LVDB type.
  if(p.key==='mw'||p.key==='m_031')return 'spiral';
  switch(types[p.key]){
    case 'Sc': return 'spiral';
    case 'dIrr': case 'Irr': return 'irregular';
    case 'dIrr/dSph': return 'transition';
    case 'cE': case 'dE/dSph': return 'elliptical';
    case 'dSph': return 'spheroid';
    default: return 'neutral';
  }
}
export const familyNames:Record<Appearance,readonly [string,string]>={
  spiral:['Espiral','Spiral'],spheroid:['Anã esferoidal','Spheroidal dwarf'],
  elliptical:['Elíptica / esferoidal','Elliptical / spheroidal'],irregular:['Irregular','Irregular'],
  transition:['Anã de transição','Transition dwarf'],open:['Classificação incerta','Uncertain classification'],
  neutral:['Sem tipo no catálogo','No catalogue type'],
};
const baseRadius:Record<Appearance,number>={spiral:42,spheroid:8.5,elliptical:13,irregular:18,transition:12,neutral:7,open:5};
export function radius(kind:Appearance,zoom:number,narrow:boolean){
  return baseRadius[kind]*(narrow?.80:1)*(kind==='open'||kind==='neutral'?Math.min(1.9,zoom**.24):zoom**.60);
}
export type Vector=[number,number,number];
export type Project=(v:number[])=>Screen;
const bases=new Map<string,{a:Vector;b:Vector;n:Vector}>();
/** Stable synthetic body axes, never the observed position angle or disk inclination. */
export function basis(key:string) {
  const cached=bases.get(key);if(cached)return cached;
  let h=2166136261;
  for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
  const phi=(h%65521)/65521*2*Math.PI;
  const cos=.12+.77*((Math.imul(h,2654435761)>>>0)/4294967296);
  const sin=Math.sqrt(1-cos*cos),c=Math.cos(phi),s=Math.sin(phi);
  const a:Vector=[c,s,0],b:Vector=[-s*cos,c*cos,sin],n:Vector=[s*sin,-c*sin,cos];
  const axes={a,b,n};bases.set(key,axes);return axes;
}
export const thickness:Record<Family,number>={spiral:.10,spheroid:.59,elliptical:.55,irregular:.43,transition:.54};
/** Project a triaxial representation; the central coordinate is deliberately not an input. */
export function attitude(key:string,kind:Family,project:Project) {
  const axes=basis(key),a=project(axes.a),b=project(axes.b),n=project(axes.n);
  const q=thickness[kind],z=Math.min(1,Math.abs(n.depth));
  const ratio=Math.sqrt(q*q+(1-q*q)*z*z);
  // The line of nodes lies perpendicular to the projected minor axis.
  const angle=Math.atan2(n.u,-n.v);
  return {a,b,n,ratio,angle};
}

// A sparse, shared 3-D cloud adds off-plane stars in close-up; no per-object meshes.
export const clouds=Object.fromEntries(families.map((f,idx)=>{
  let h=8719+idx;
  const rnd=()=>((h=Math.imul(1664525,h)+1013904223|0)>>>0)/4294967296;
  const points=Array.from({length:128},()=>{
    const r=-Math.log(Math.max(.001,rnd()*rnd()))*.135;
    const t=(f==='spiral'?(rnd()<.5?0:Math.PI)+2.1*Math.log1p(5.4*r)+(rnd()-.5)*.8:rnd()*Math.PI*2);
    const z=(rnd()+rnd()+rnd()-1.5)*thickness[f]*.34;
    return [Math.cos(t)*r,Math.sin(t)*r,z] as Vector;
  });
  return [f,points];
})) as Record<Family,Vector[]>;
