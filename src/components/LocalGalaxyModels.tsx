import {memo} from 'react';
import {attitude,clouds,families,type Appearance,type Project} from '@/lib/local-galaxy-model';

export const ModelDefs=memo(function ModelDefs({id}:{id:string}) {
  return <defs aria-hidden="true">
    <radialGradient id={id+'-glow'}><stop stopColor="#cfdeef" stopOpacity=".65"/>
      <stop offset=".31" stopColor="#98afce" stopOpacity=".34"/><stop offset=".72" stopColor="#7187a9" stopOpacity=".12"/>
      <stop offset="1" stopColor="#7187a9" stopOpacity="0"/></radialGradient>
    <radialGradient id={id+'-core'}><stop stopColor="#fff6d6"/><stop offset=".22" stopColor="#f6d9ae" stopOpacity=".90"/>
      <stop offset=".58" stopColor="#ddaf87" stopOpacity=".34"/><stop offset="1" stopColor="#ab9b91" stopOpacity="0"/></radialGradient>
    {['#8dc9ff','#ffc582','#6ae3c9'].map(color=><radialGradient key={color} id={id+'-tint-'+color.slice(1)}>
      <stop stopColor={color} stopOpacity=".28"/><stop offset=".55" stopColor={color} stopOpacity=".11"/>
      <stop offset="1" stopColor={color} stopOpacity="0"/>
    </radialGradient>)}
    {families.map(k=><image key={k} id={id+'-'+k} x="-1" y="-1" width="2" height="2" href={'/imagery/local-group/'+k+'.webp'}/>)}
  </defs>;
});

type Props={id:string;objectKey:string;kind:Appearance;x:number;y:number;r:number;project:Project;accent:string;detail:boolean};
const n=(x:number)=>x.toFixed(3);
export function GalaxyModel({id,objectKey,kind,x,y,r,project,accent,detail}:Props) {
  const data={'data-galaxy':objectKey,'data-model':kind};
  if(kind==='open'||kind==='neutral')return <g {...data} transform={'translate('+n(x)+' '+n(y)+')'}>
    <circle r={r} stroke={accent} fill="#071427" fillOpacity=".75" strokeWidth={kind==='open'?1.4:.8} strokeDasharray={kind==='open'?'3 2':undefined}/>
  </g>;
  const {a,b,n:normal,ratio,angle}=attitude(objectKey,kind,project);
  const tr='rotate('+n(angle*180/Math.PI)+') scale(1 '+n(ratio)+')';
  // Thin arms keep their true projected axes, even edge-on. The separately projected
  // halo/bulge supplies a visible thickness and the second, volumetric depth cue.
  const disc='matrix('+[a.u,a.v,b.u,b.v,0,0].map(n).join(' ')+')';
  let sparks='';
  if(detail)for(const [u,v,w] of clouds[kind]){
    sparks+='M'+n((u*a.u+v*b.u+w*normal.u)*r)+' '+n((u*a.v+v*b.v+w*normal.v)*r)+'h.01';
  }
  return <g {...data} transform={'translate('+n(x)+' '+n(y)+')'} pointerEvents="none">
    <g transform={'scale('+n(r)+')'}>
      <g transform={tr}>
        <ellipse rx="1.12" ry="1.12" fill={'url(#'+id+'-glow)'} opacity={kind==='spiral'?.72:.45}/>
        <ellipse rx="1.06" ry="1.06" fill={'url(#'+id+'-tint-'+accent.slice(1)+')'}/>
      </g>
      <use href={'#'+id+'-'+kind} transform={kind==='spiral'?disc:tr}/>
      {kind==='spiral'&&<g transform={'rotate('+n(angle*180/Math.PI)+')'}>
        <ellipse rx=".31" ry={.13+.16*ratio} fill={'url(#'+id+'-core)'}/>
      </g>}
    </g>
    {detail&&<path data-resolved="true" d={sparks} fill="none" stroke="#fff9e6" strokeOpacity=".65"
      strokeWidth={Math.min(1.45,.48+r*.004)} strokeLinecap="round"/>}
    <circle r={kind==='spiral'?1.15:.8} fill={accent} opacity=".85"/>
  </g>;
}
