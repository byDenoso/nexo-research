import local from '../../public/observatory/sky/local.json';
import basin from '../../public/observatory/sky/laniakea.json';

export type Field = 'group'|'mw'|'m31'|'laniakea';
export type Galaxy = typeof local[number];
export const origin = {key:'mw',group:'mw',name:'Milky Way',host:'',xyz:[0,0,0],confirmed:true,real:true,
  distance:8.122,minus:null,plus:null,adopted:false,ra:266.4051,dec:-28.936175,ref:''};
export const galaxies:Galaxy[]=[origin,...local];
export const step=basin.step;
export const cells = basin.cells.map(r=>r.map(i=>i*step));
export const layers=basin.levels.map(level=>({z:level.z, rings:level.rings.map(ring=>
  ring.map(p=>[p[0]!*step,p[1]!*step,level.z*step]))}));
export const byKey = new Map(galaxies.map(r=>[r.key,r]));
export const fields = ['group','mw','m31','laniakea'] as const;
export const views = {
  group:{yaw:2.3,tilt:1.15}, mw:{yaw:1,tilt:-1.25}, m31:{yaw:1.2,tilt:-.95}, laniakea:{yaw:2.64,tilt:.47},
};
export const titles = {
  group:['Grupo Local','Local Group'],mw:['Via Láctea','Milky Way'],m31:['Andrômeda','Andromeda'],laniakea:['Laniakea','Laniakea'],
} as const;
const aliases:Record<string,[string,string]>={
  mw:['Via Láctea','Milky Way'],m_031:['Andrômeda · M31','Andromeda · M31'],m_033:['Triângulo · M33','Triangulum · M33'],
  lmc:['Grande Nuvem de Magalhães','Large Magellanic Cloud'],smc:['Pequena Nuvem de Magalhães','Small Magellanic Cloud'],
};
export const label=(r:Galaxy,pt:boolean)=>aliases[r.key]?.[pt?0:1]??r.name;
export const compactName=(r:Galaxy,pt:boolean)=>({m_031:'M31',m_033:'M33',lmc:'LMC',smc:'SMC'} as Record<string,string>)[r.key]??label(r,pt);
export const isCentre=(r:Galaxy)=>r.key==='mw'||r.key==='m_031';
export const members=(field:Field,uncertain:boolean)=>galaxies.filter(g=>
  (field==='group'||g.group===field) && (uncertain||g.confirmed));
export const signature=(galaxy:Galaxy)=>galaxy.group==='mw'?'#8dc9ff':galaxy.group==='m31'?'#ffc582':'#6ae3c9';

export type View={yaw:number;tilt:number};
export type Screen={u:number;v:number;depth:number};
// Rotate in 3-D, then project orthographically. Units are isotropic at every zoom.
export function projection(view:View,portrait:boolean) {
  const c=Math.cos(view.yaw),d=Math.sin(view.yaw),s=Math.sin(view.tilt),f=Math.cos(view.tilt);
  return (xyz:number[]):Screen=>{
    const u=xyz[0]!*c+xyz[1]!*d, t=xyz[1]!*c-xyz[0]!*d;
    const v=t*s-xyz[2]!*f,depth=t*f+xyz[2]!*s;
    return portrait?{u:-v,v:u,depth}:{u,v,depth};
  };
}

export function frame(points:Screen[], width:number,height:number,zoom:number,anchor:Screen) {
  const us=points.map(p=>p.u), vs=points.map(p=>p.v);
  const u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs);
  const scale=Math.min((width-64)/(u1-u0),(height-94)/(v1-v0))*zoom;
  const cu=zoom>1?anchor.u:(u1+u0)/2, cv=zoom>1?anchor.v:(v1+v0)/2;
  const position=({u,v}:Screen)=>({x:width/2+(u-cu)*scale,y:height/2+(v-cv)*scale});
  const length=[.5,1,2,5,10,20,50,100,200,500].filter(n=>n*scale<width*.24).at(-1)??.5;
  return {position,scale,length};
}
