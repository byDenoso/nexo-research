'use client';

import {useEffect, useRef, useState} from 'react';
import type {Locale} from '@/lib/i18n';
import {clamp} from '@/lib/sky-atlas';
import {byKey,cells,layers,step,compactName,fields,frame,isCentre,label,members,origin,projection,signature,titles,views,
  type Field,type Galaxy,type Screen,type View} from '@/lib/nearby';
import {captureSvg} from './experiments/download';
import s from './SkyAtlas.module.css';
import a from './LocalUniverse.module.css';

type XY={x:number;y:number};
type Target=XY & {p:Galaxy;depth:number};
const number=(n:number,pt:boolean,max=2)=>n.toLocaleString(pt?'pt-BR':'en',{maximumFractionDigits:max});
const pos=({x,y}:XY)=>x.toFixed(2)+','+y.toFixed(2);
const dark='#071427';
const bright=['m_031','mw','m_033','lmc','smc','ngc_0185','draco_1','fornax_1','leo_1','ngc_6822','leo_t','ic_1613','wlm','andromeda_02','andromeda_07','sculptor_1'];
const link='https://github.com/apace7/local_volume_database/releases/tag/v1.1.3';

function Labels({targets,primary,width,height,pt}:{targets:Target[];primary:string;width:number;height:number;pt:boolean}) {
  const boxes:{x:number;y:number;w:number}[]=[];
  return [primary,...bright.filter(k=>k!==primary)].map(key=>{
    const point=targets.find(t=>t.p.key===key);
    if(!point || boxes.length>=(width<480?6:10))return null;
    const {x,y,p}=point;
    if (x<0||y<0||x>width||y>height)return null;
    const name=compactName(p,pt);
    const w=name.length*7.6+12;
    for (const [dx,dy] of [[15,-20],[15,23],[-w-15,-20],[-w-15,23],[15,-41],[-w-15,44]] as const) {
      const tx=x+dx,ty=y+dy;
      if(tx<4||tx+w>width-4||ty<34||ty>height-24)continue;
      if(boxes.some(b=>Math.abs(b.y-ty)<20 && tx<b.x+b.w+5 && tx+w>b.x-5))continue;
      if(key!==primary&&!isCentre(p)&&targets.some(t=>Math.abs(t.y-ty+4)<10&&t.x>tx-2&&t.x<tx+w+2))continue;
      boxes.push({x:tx,y:ty,w});
      return <g key={key}>
        <path d={'M'+x+','+y+'L'+(dx>0?tx:tx+w)+','+(ty-4)} stroke={signature(p)} strokeOpacity=".6"/>
        <text x={dx>0?tx:tx+w} y={ty} textAnchor={dx>0?'start':'end'} fill={key===primary?'white':signature(p)}
          fontSize="13" fontWeight="550" stroke={dark} strokeWidth="4" paintOrder="stroke">{name}</text>
      </g>;
    }
    return null;
  });
}

// One vertex for every occupied CF4 cell. Batch identical depth tones for light touch rotation.
function Basin({projected,position,scale,cut,locate,outline}:{projected:Screen[];position:(p:Screen)=>XY;scale:number;cut:number;locate:(p:number[])=>XY;outline:boolean}) {
  const depth=projected.map(p=>p.depth);
  const min=Math.min(...depth), span=Math.max(...depth)-min;
  const tones=Array.from({length:16},()=>[] as string[]);
  projected.forEach((p,i)=>{
    if(cells[i]![2]!>cut*step)return;
    const bin=Math.round((p.depth-min)/span*15);
    tones[bin]!.push('M'+pos(position(p))+'h.01');
  });
  return <>
    {outline&&layers.filter(l=>l.z<=cut).map(l=><path key={l.z} fillRule="evenodd"
      d={l.rings.map(ring=>'M'+ring.map(xyz=>pos(locate(xyz))).join('L')+'Z').join('')}
      fill="#4c89d3" fillOpacity=".07" stroke={l.z===cut?'#ffca82':'#87baff'}
      strokeWidth={l.z===cut?1.6:.9} strokeOpacity={l.z===cut?1:.46}/>)}
    {tones.map((points,i)=><g key={i} fill="none" strokeLinecap="round">
    <path d={points.join('')} stroke="#337bc8" strokeOpacity=".035" strokeWidth={Math.max(4,scale*8)}/>
    <path d={points.join('')} stroke={i>11?'#d3edff':i>6?'#81b8f6':'#618fc7'} strokeOpacity={.22+i/24} strokeWidth={Math.max(1.55,scale*1.25)}/>
    </g>)}
  </>;
}

function Details({galaxy:g,pt}:{galaxy:Galaxy;pt:boolean}) {
  const mw=g.key==='mw';
  const host=byKey.get(g.host);
  const status=(!g.real?(pt?'Existência a confirmar':'Existence uncertain'):!g.confirmed?(pt?'Natureza galáctica a confirmar':'Galaxy classification uncertain'):(pt?'Galáxia confirmada':'Confirmed galaxy'));
  return <div aria-live="polite" className={a.details}>
    <h3>{label(g,pt)}</h3>
    <p>{mw?(pt?'Centro do referencial':'Reference centre'):status}</p>
    <dl>
      {host && <div><dt>{pt?'Hospedeira no catálogo':'Catalogue host'}</dt><dd>{compactName(host,pt)}</dd></div>}
      <div><dt>{pt?'Distância ao Sol':'From the Sun'}</dt>
        <dd>{number(g.distance,pt,3)} kpc</dd></div>
      {g.plus!=null && g.minus!=null && <div><dt>{pt?'Incerteza':'Uncertainty'}</dt><dd>−{number(g.minus,pt)} / +{number(g.plus,pt)} kpc</dd></div>}
      {!mw && <div><dt>{pt?'Ao centro da Via Láctea':'From the Galactic centre'}</dt><dd>{number(Math.hypot(...g.xyz),pt,1)} kpc</dd></div>}
    </dl>
    {g.adopted && <p>{pt?'Distância adotada de M31.':'Distance adopted from M31.'}</p>}
    {mw && <p>{pt?'O Sol fica a cerca de 8,1 kpc do centro que usamos como origem.':'The Sun lies about 8.1 kpc from the centre used as the origin.'}</p>}
    {!mw && <p>{pt?'Coordenadas equatoriais':'Equatorial coordinates'}<br/>{pt?'AR':'RA'} {number(g.ra,pt,4)}° · Dec {number(g.dec,pt,4)}°</p>}
  </div>;
}

export function LocalUniverse({locale}:{locale:Locale}) {
  const pt=locale==='pt';
  const [field,change]=useState<Field>('group');
  const [camera,turn]=useState<View>(views.group);
  const [focus,choose]=useState('mw');
  const [hover,trace]=useState('');
  const [uncertain,include]=useState(true);
  const [zoom,magnify]=useState(1);
  const [cut,slice]=useState(23);
  const [outline,showLines]=useState(true);
  const [{width,height},resize]=useState({width:800,height:490});
  const [busy,save]=useState<'idle'|'busy'|'failed'>('idle');
  const svg=useRef<SVGSVGElement>(null);
  const drag=useRef<({id:number;view:View;moved:boolean}&XY)|null>(null);
  const basin=field==='laniakea';
  const gal=byKey.get(focus)!;
  const group=members(field,uncertain);
  const project=projection(camera,width<height&&field!=='mw');
  const cloud=basin?cells.map(project):group.map(p=>project(p.xyz));
  const {position,scale,length}=frame(cloud,width,height,zoom,project(gal.xyz));
  const locate=(xyz:number[])=>position(project(xyz));
  const targets=(basin?[origin]:group).map(p=>({p,...locate(p.xyz),depth:project(p.xyz).depth})).sort((l,r)=>l.depth-r.depth);
  const selected=targets.find(t=>t.p===gal)!;
  const marker=targets.find(t=>t.p.key===hover)??selected;
  const title=titles[field][pt?0:1];
  const unit=basin?'h⁻¹ Mpc':'kpc';
  const count=basin?cells.filter(p=>p[2]!<=cut*step).length:group.length;
  const pending=members(field,true).filter(g=>!g.confirmed).length;
  const scope=field==='mw' ? (pt?'Via Láctea e 71 sistemas, dos quais 57 são galáxias confirmadas.':'Milky Way and 71 systems, 57 of them confirmed galaxies.')
    :field==='m31' ? (pt?'M31 e M33 com 43 sistemas, dos quais 42 são galáxias confirmadas.':'M31 and M33 with 43 systems, 42 of them confirmed galaxies.')
    :(pt?'O campo inclui 13 sistemas próximos às duas amostras.':'The field includes 13 systems near the two samples.');
  const totalsign=number(count,pt,0)+' '+(basin?(pt?'células':'cells'):(pt?'sistemas':'systems'));
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      const {width:w,height:h}=entry!.contentRect;
      if(w>100&&h>100)resize({width:Math.round(w),height:Math.round(h)});
    });
    observer.observe(svg.current!);
    return ()=>observer.disconnect();
  },[]);
  function navigate(next:Field) {
    change(next);turn(views[next]);magnify(1);choose(next==='m31'?'m_031':'mw');trace('');slice(23);
  }
  function rotate(dx:number,dy:number,base=camera) {
    turn({yaw:base.yaw+dx,tilt:clamp(base.tilt+dy,-Math.PI/2,Math.PI/2)});
  }
  function key(e:React.KeyboardEvent) {
    switch(e.key){
      case 'ArrowLeft':rotate(-.18,0);break;
      case 'ArrowRight':rotate(.18,0);break;
      case 'ArrowUp':rotate(0,.13);break;
      case 'ArrowDown':rotate(0,-.13);break;
      case '+':case '=':magnify(Math.min(4,zoom*2));break;
      case '-':magnify(Math.max(1,zoom/2));break;
      case 'Home':navigate(field);break;
      default:return;
    }
    e.preventDefault();
  }
  function nearest(e:React.PointerEvent<SVGSVGElement>) {
    const rect=e.currentTarget.getBoundingClientRect();
    const x=(e.clientX-rect.left)*width/rect.width,y=(e.clientY-rect.top)*height/rect.height;
    let limit=e.pointerType==='touch'?23:13;
    let best='';
    for(const t of targets){
      const distance=Math.hypot(t.x-x,t.y-y);
      if(distance<limit){best=t.p.key;limit=distance}
    }
    return best;
  }
  function move(e:React.PointerEvent<SVGSVGElement>) {
    const d=drag.current;
    if(!d) {if(!basin && e.pointerType==='mouse')trace(nearest(e));return}
    if(d.id!==e.pointerId)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(Math.hypot(dx,dy)<5&&!d.moved)return;
    d.moved=true;
    rotate(-dx*4/width,dy*3/height,d.view);
  }
  function plane(p:Galaxy,r:number) {
    return Array.from({length:81},(_,i)=>{
      const phi=Math.PI*i/40;
      return (i?'L':'M')+pos(locate([p.xyz[0]!+r*Math.cos(phi),p.xyz[1]!+r*Math.sin(phi),p.xyz[2]!]));
    }).join('')+'Z';
  }
  async function output(png:boolean) {
    save('busy');
    try {
      await captureSvg(svg.current!,'NEXO-'+field+'-'+focus,{png,caption:basin?
        'Cosmicflows-4 · Giani et al. · SGZ ≤ '+number(cut*step,pt,4)+' h⁻¹ Mpc':
        label(gal,pt)+' · '+number(gal.distance,pt,3)+' kpc '+(pt?'do Sol · círculos vazios indicam classificação incerta':'from Sun · open circles indicate uncertain status'),
        source:basin?'CF4 · Giani et al. (2024)':'Pace · LVDB v1.1.3'});
      save('idle');
    }catch{save('failed')}
  }
  return <section className={s.section} id="grupo-local" aria-labelledby="near-title">
    <div className={s.head}>
      <div><small>{pt?'Atlas tridimensional':'Three-dimensional atlas'}</small>
        <h2 id="near-title">{pt?'Da Via Láctea a Laniakea':'From the Milky Way to Laniakea'}</h2></div>
      <p>{pt?'Gire o mapa e veja como a distância separa vizinhas aparentes. Aproxime-se da Via Láctea ou de Andrômeda. Em Laniakea, cada ponto representa uma região do espaço.':'Rotate to see how far apart apparent neighbours can be. Explore the Milky Way or Andromeda up close. In Laniakea each point represents a region of space.'}</p>
    </div>
    <div className={a.scales} role="group" aria-label={pt?'Escala espacial':'Spatial scale'}>
      {fields.map(k=><button key={k} aria-pressed={field===k} onClick={()=>navigate(k)}>{titles[k][pt?0:1]}</button>)}
    </div>
    <div className={a.layout}>
      <div className={a.instrument}>
        <svg className={a.stage} ref={svg} viewBox={'0 0 '+width+' '+height} tabIndex={0} role="group"
          aria-label={title+' · '+totalsign} aria-describedby="near-controls"
          onKeyDown={key}
          onPointerDown={e=>{if(e.button!==0||drag.current)return;
            e.currentTarget.setPointerCapture(e.pointerId);trace('');
            drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,view:camera,moved:false};
          }}
          onPointerMove={move} onPointerLeave={()=>trace('')}
          onPointerUp={e=>{
            const d=drag.current;
            if(d?.id!==e.pointerId)return;
            if(!d.moved&&!basin){const k=nearest(e);if(k)choose(k)}
            drag.current=null;
          }} onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null}}>
          <rect width="100%" height="100%" fill={dark}/>
          {basin?<Basin projected={cloud} position={position} scale={scale} cut={cut} locate={locate} outline={outline}/>:
            group.filter(isCentre).map(p=><g key={p.key} stroke={signature(p)} fill="none" strokeWidth=".8">
              {[100,200,300].map(r=><path key={r} d={plane(p,r)} opacity={r===300 ? .42 : .23} strokeDasharray={r===300?'4 4':undefined}/>)}
            </g>)}
          {!basin&&field==='group'&&<path d={'M'+pos(locate(origin.xyz))+'L'+pos(locate(byKey.get('m_031')!.xyz))} stroke="#92aaca" strokeDasharray="2 6" opacity=".75"/>}
          {targets.map(({p,x,y,depth})=>{
            const r=isCentre(p)?6:p.key==='m_033'||p.key==='lmc'||p.key==='smc'?4.5:3.1;
            return <g key={p.key} stroke={signature(p)} opacity={isCentre(p)||p===marker.p?1:.8+.2*Math.tanh(depth/150)}>
              {isCentre(p)&&<circle cx={x} cy={y} r="11" fill="none" opacity=".65"/>}
              <circle cx={x} cy={y} r={r} strokeWidth={p.confirmed ? .6 : 1.6} fill={p.confirmed?signature(p):dark}/>
            </g>;
          })}
          <circle cx={selected.x} cy={selected.y} r="15" stroke="#fff" strokeWidth="1.5" fill="none"/>
          {marker!==selected && <circle cx={marker.x} cy={marker.y} r="10" stroke="#fff" fill="none"/>}
          <Labels targets={targets} primary={marker.p.key} pt={pt} width={width} height={height}/>
          <g fontFamily="monospace" fontSize="12" fill="#d2e4ff" paintOrder="stroke" stroke={dark} strokeWidth="3">
            <text x="17" y="25">{totalsign}</text><text x={width-17} y="25" textAnchor="end">{zoom}×</text>
            <text x="17" y={height-24}>{number(length,pt)} {unit}</text>
            <path d={'M18 '+(height-18)+'v6m0 -3h'+scale*length+'m0 -3v6'} stroke="#d2e4ff" fill="none" strokeWidth="1.5"/>
            <text x={width-17} y={height-13} textAnchor="end">{basin?'CF4':'LVDB v1.1.3'} · NEXO</text>
          </g>
        </svg>
        <span hidden id="near-controls">{pt?'Setas para girar, mais e menos para ampliar.':'Arrows rotate, plus and minus zoom.'}</span>
        <div className={a.controls}>
          <div role="group" aria-label={pt?'Girar o atlas':'Rotate atlas'}>
            {([[-.24,0,'←'],[.24,0,'→'],[0,.24,'↑'],[0,-.24,'↓']] as const).map(([x,y,t],i)=>
              <button key={t} aria-label={(pt?['Girar à esquerda','Girar à direita','Inclinar para cima','Inclinar para baixo']:['Rotate left','Rotate right','Tilt up','Tilt down'])[i]} onClick={()=>rotate(x,y)}>{t}</button>)}
          </div>
          <div role="group" aria-label={pt?'Zoom no objeto':'Zoom to object'}>
            <button aria-label={pt?'Afastar':'Zoom out'} disabled={zoom===1} onClick={()=>magnify(zoom/2)}>−</button>
            <button aria-label={pt?'Aproximar':'Zoom in'} disabled={zoom===4} onClick={()=>magnify(zoom*2)}>+</button>
            <button onClick={()=>navigate(field)}>{pt?'Repor vista':'Reset view'}</button>
          </div>
        </div>
      </div>
      <div className={a.panel}>
        {basin?<div className={a.details}>
          <h3>{pt?'Bacia de atração':'Basin of attraction'}</h3>
          <p>{pt?'Cada ponto é o centro de uma célula da reconstrução de Laniakea. A Via Láctea marca a origem e permanece visível como referência.':'Each dot is the centre of a cell in the Laniakea reconstruction. The Milky Way marks the origin and stays visible as a reference.'}</p>
          <label>{pt?'Corte em altura':'Height cut'} · SGZ ≤ {number(cut*step,pt,4)} h⁻¹ Mpc
            <input type="range" min="-7" max="23" value={cut} onChange={e=>slice(Number(e.target.value))}/>
          </label>
          <p aria-live="polite">{number(count,pt)} / {number(cells.length,pt)} {pt?'células no corte':'cells in slice'}</p>
          <label className={a.check}><input type="checkbox" checked={outline} onChange={e=>showLines(e.target.checked)}/>{pt?'Contornos das camadas':'Layer contours'}</label>
          <p>{pt?'O brilho indica profundidade na vista atual. Esta geometria depende do modelo de reconstrução.':'Brightness encodes depth in this view. The geometry depends on the reconstruction model.'}</p>
        </div>:<>
          <label>{pt?'Selecionar objeto':'Select object'}
            <select value={focus} onChange={e=>{choose(e.target.value);trace('')}}>
              {[...group].sort((l,r)=>label(l,pt).localeCompare(label(r,pt),locale)).map(p=>
                <option value={p.key} key={p.key}>{label(p,pt)}{p.confirmed?'':' (?)'}</option>)}
            </select>
          </label>
          <Details pt={pt} galaxy={gal}/>
          <p className={a.scope}>{scope}</p>
          <label className={a.check}>
            <input type="checkbox" checked={uncertain} onChange={e=>{include(e.target.checked);if(!gal.confirmed)choose(field==='m31'?'m_031':'mw')}}/>
            {pt?'Incluir classificações incertas':'Include uncertain classifications'} ({pending})
          </label>
        </>}
      </div>
    </div>
    <div className={s.bar}>
      {basin?<span className={s.source}>Cosmicflows-4 · Giani et al.</span>:
        <div className={a.key}>
          {([['mw',titles.mw[pt?0:1]],['m_031',titles.m31[pt?0:1]],['leo_t',pt?'Campo':'Field']] as const)
            .filter(([k])=>field==='group'||byKey.get(k)?.group===field)
            .map(([k,t])=><span key={k}><i style={{background:signature(byKey.get(k)!)}}/>{t}</span>)}
          {uncertain&&<span><i/>{pt?'Classificação incerta':'Uncertain status'}</span>}
        </div>}
      <div className={s.switch} role="group" aria-label={pt?'Exportar mapa':'Export map'}>
        <button disabled={busy==='busy'} onClick={()=>output(false)}>SVG</button>
        <button disabled={busy==='busy'} onClick={()=>output(true)}>PNG</button>
        <a download href={'/observatory/sky/'+(basin?'laniakea':'local')+'.json'}>JSON</a>
      </div>
    </div>
    {busy==='failed'&&<p role="alert">{pt?'Falha ao exportar. Tente SVG.':'Export failed. Try SVG.'}</p>}
    {basin?<p className={s.note}>{pt?'Geometria supergaláctica de uma reconstrução do Cosmicflows-4. O corte remove camadas acima da altura selecionada. Os contornos passam a meia distância entre células ocupadas e vazias.':'Supergalactic geometry from a Cosmicflows-4 reconstruction. The cut removes layers above the selected height. Contours run halfway between occupied and empty cells.'} <a href="https://leolardo.github.io/Laniakea_Backreaction/">Giani et al.</a> · <a href="https://doi.org/10.1088/1475-7516/2026/09/E03">{pt?'Errata':'Erratum'}</a></p>:
      <p className={s.note}>{pt?'Arraste para girar e toque em um ponto para selecioná-lo. Os anéis de referência, espaçados em 100 kpc, ajudam a comparar distâncias. Os símbolos não representam tamanhos nem órbitas.':'Drag to rotate and tap a point to select it. Reference rings are spaced 100 kpc apart. Symbols indicate neither sizes nor orbits.'} <a href={link}>Pace · LVDB v1.1.3</a></p>}
    <details className={s.methods}><summary>{pt?'O que entra no mapa':'What the map includes'}</summary>
      <p>{pt?'Incluímos a Via Láctea, M31 e M33, as 71 entradas da amostra da Via Láctea e as 43 da amostra de M31 no Local Volume Database, além de 13 sistemas de campo a até 1 Mpc do centro adotado pelo catálogo para o Grupo Local. As amostras incluem possíveis satélites da Grande Nuvem de Magalhães e de M33. Pertencer à amostra não comprova vínculo gravitacional.':'We include the Milky Way, M31 and M33, all 71 entries in the Milky Way sample and all 43 in the M31 sample of the Local Volume Database, plus 13 field systems within 1 Mpc of the catalogue’s Local Group centre. These samples include possible satellites of the Large Magellanic Cloud and M33. Sample membership alone does not establish gravitational binding.'}</p>
      <p>{pt?'O atlas usa posição no céu e distância ao Sol em quiloparsecs (kpc), no referencial galactocêntrico do Astropy. As incertezas são do catálogo ou derivadas dos erros no módulo de distância. O preenchimento aberto inclui objetos cuja própria existência ainda é incerta. A projeção é ortográfica e a barra acompanha o enquadramento.':'The atlas uses sky positions and distances from the Sun in kiloparsecs (kpc) in the Astropy Galactocentric frame. Uncertainties are tabulated or derived from distance modulus errors. Open markers include objects whose existence is uncertain. The projection is orthographic and the scale bar tracks the view.'}</p>
      <a href="https://arxiv.org/abs/2411.07424">Local Volume Database</a> · <a href="/observatory/sky/sources.json">{pt?'Fontes e hashes':'Sources and hashes'}</a>
    </details>
  </section>;
}
