'use client';
import {useEffect, useId, useMemo, useRef, useState} from 'react';
import {scaleLinear} from 'd3-scale';
import {line} from 'd3-shape';
import {expansionPoint,referenceModel} from '@/lib/expansion';
import type {Locale} from '@/lib/i18n';
import {BaoResiduals} from './BaoResiduals';
import {captureSvg, csvDownload} from './download';

type Observable = 'h'|'distance'|'a'|'residual';
const quantities:Record<Observable,[string,string,string]> = {
  h:['Taxa de expansão','Expansion rate','km/s/Mpc'],
  distance:['Distância comóvel','Comoving distance','Mpc'],
  a:['Fator de escala','Scale factor',''],
  residual:['Diferença na expansão','Expansion difference','%'],
};
export function ModelCurves({locale,desi=false}:{locale:Locale;desi?:boolean}) {
  const pt=locale==='pt', title=useId(), svg=useRef<SVGSVGElement>(null);
  const [model,setModel]=useState({...referenceModel,w0:-.85,wa:.2});
  const [view,setView]=useState<Observable>('h'),[index,setIndex]=useState(40);
  const [showResiduals,setShowResiduals]=useState(false);
  const [captureError,setCaptureError]=useState(false);
  const f=(n:number,d=2)=>n.toLocaleString(pt?'pt-BR':'en-GB',{maximumFractionDigits:d});
  const data=useMemo(()=>Array.from({length:101},(_,i)=>{
    const z=i/50, ref=expansionPoint(z,{...model,w0:-1,wa:0}), alt=expansionPoint(z,model);
    return {z,ref,alt,residual:100*(alt.h/ref.h-1)};
  }),[model]);
  type Row = typeof data[number];
  const point=data[index]!, axisTime=view==='a', diff=view==='residual';
  const xv=(p:Row,alt:boolean)=>axisTime?(alt?p.alt:p.ref).lookback:p.z;
  const yv=(p:Row,alt:boolean)=>view==='residual'?(alt?p.residual:0):(alt?p.alt:p.ref)[view];
  const x=scaleLinear().domain([0,Math.max(...data.map(p=>Math.max(xv(p,true),xv(p,false))))]).range([65,482]);
  const ys=data.flatMap(p=>[yv(p,true),yv(p,false)]);
  const y=scaleLinear().domain([Math.min(0,...ys),Math.max(diff?.1:1,...ys)]).nice(4).range([187,24]);
  const path=(alt:boolean)=>line<Row>().x(p=>x(xv(p,alt))).y(p=>y(yv(p,alt)))(data)??'';
  const selectPoint=(clientX:number,clientY:number)=>{
    const el=svg.current, matrix=el?.getScreenCTM();
    if(!el||!matrix)return;
    const screen=el.createSVGPoint();screen.x=clientX;screen.y=clientY;
    const p=screen.matrixTransform(matrix.inverse());
    if(p.x<65||p.x>482||p.y<24||p.y>187)return;
    if(!axisTime){setIndex(Math.max(0,Math.min(100,Math.round(x.invert(p.x)*50))));return;}
    // Both models can have different lookback times at the same z. Inspect the nearest actual sample.
    let nearest=0,distance=Infinity;
    for(let i=0;i<data.length;i++)for(const alt of [false,true]){
      const row=data[i]!,d=(x(xv(row,alt))-p.x)**2+(y(yv(row,alt))-p.y)**2;
      if(d<distance){distance=d;nearest=i;}
    }
    setIndex(nearest);
  };
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animations=Array.from(svg.current?.querySelectorAll<SVGPathElement>('[data-curve]')??[])
      .map(el=>el.animate([{opacity:.48},{opacity:1}],{duration:220,easing:'ease-out'}));
    return ()=>animations.forEach(a=>a.cancel());
  },[view,model]);
  const xLabel=axisTime?(pt?'Tempo de retrospecto (Gyr)':'Lookback time (Gyr)'):'Redshift';
  const rows=[
    [pt?'Expansão (km/s/Mpc)':'Expansion (km/s/Mpc)',point.ref.h,point.alt.h],
    [pt?'Distância comóvel (Mpc)':'Comoving distance (Mpc)',point.ref.distance,point.alt.distance],
    [pt?'Retrospecto (Gyr)':'Lookback (Gyr)',point.ref.lookback,point.alt.lookback],
    [pt?'Escala':'Scale',point.ref.a,point.alt.a],
  ] as const;
  function saveCsv() {
    csvDownload('nexo-expansion-models',[
      ['z','a','Omega_m','H0_km_s_Mpc','w0_CPL','wa_CPL','H_LCDM','H_CPL','D_C_LCDM_Mpc','D_C_CPL_Mpc','lookback_LCDM_Gyr','lookback_CPL_Gyr','delta_H_percent'],
      ...data.map(p=>[p.z,p.alt.a,model.omegaM,model.h0,model.w0,model.wa,p.ref.h,p.alt.h,p.ref.distance,p.alt.distance,p.ref.lookback,p.alt.lookback,p.residual]),
    ]);
  }
  function exportModels(png:boolean) {
    if (!svg.current) return;
    setCaptureError(false);
    const note = pt ? 'Simulação · ΛCDM contínua / CPL tracejada' : 'Simulation · solid ΛCDM / dashed CPL';
    const caption=note+' · H₀ = '+f(model.h0)+' km/s/Mpc · Ωₘ = '+f(model.omegaM,4)+' · w₀ = '+f(model.w0,4)+' · wₐ = '+f(model.wa,4)+' · z = '+f(point.z);
    captureSvg(svg.current,'nexo-expansion',{png,caption}).catch(()=>setCaptureError(true));
  }
  return <section id="expansion-models" className="model-lab" aria-labelledby={title}>
    <header><p className="nx-eyebrow">{pt?'Simulação ilustrativa':'Illustrative simulation'}</p>
      <h2 id={title}>{pt?'Como a energia escura muda a curva de expansão?':'How does dark energy change the expansion curve?'}</h2>
      <p>{pt?'Compare dois modelos: energia escura constante e energia escura que muda com o tempo. Experimente os controles para ver como cada hipótese altera a expansão.':'Compare two models: constant and evolving dark energy. Try the controls to see how each hypothesis changes expansion.'}</p></header>
    <div className="lab-columns"><div>
      <label className="lab-select">{pt?'Grandeza':'Observable'} <select aria-label={pt?'Grandeza':'Observable'} value={view} onChange={e=>setView(e.target.value as Observable)}>{(Object.entries(quantities) as [Observable,[string,string,string]][]).map(([id,q])=><option key={id} value={id}>{q[pt?0:1]}</option>)}</select></label>
      <svg viewBox="0 0 505 232" ref={svg} role="img" aria-label={quantities[view][pt?0:1]+' · '+xLabel} className="model-curve-inspector"
        onPointerMove={event=>{if(event.pointerType==='mouse'||event.pointerType==='pen')selectPoint(event.clientX,event.clientY);}}
        onClick={event=>selectPoint(event.clientX,event.clientY)}>
        <g fontSize="12" fill="currentColor"><text x="6" y="15">{quantities[view][2]}</text>
          {y.ticks(4).map(n=><g key={n}><path d={'M65 '+y(n)+'H482'} stroke="var(--line)" fill="none"/><text x="57" y={y(n)+4} textAnchor="end">{f(n,1)}</text></g>)}
          {x.ticks(5).map(n=><text key={n} x={x(n)} y="206" textAnchor="middle">{f(n,1)}</text>)}
          <text x="275" y="226" textAnchor="middle">{xLabel}</text></g>
        {[false,true].map(alt=><g key={String(alt)} stroke={alt?'var(--model-b)':'var(--accent)'} fill="none">
          <path data-curve="" d={path(alt)} strokeWidth="2.5" strokeDasharray={alt?'7 4':undefined}/>
          <circle cx={x(xv(point,alt))} cy={y(yv(point,alt))} r="4" strokeWidth="2" fill="var(--surface)"/></g>)}
      </svg>
      <p className="lab-legend"><span>━ {pt?'Energia escura constante':'Constant dark energy'}</span><span>┄ {pt?'Energia escura variável':'Evolving dark energy'}</span></p>
      <div className="experiment-sliders">
        <label>Redshift: {f(point.z)} <input aria-label="Redshift z" type="range" min="0" max="100" step="1" value={index} onChange={e=>setIndex(Number(e.target.value))}/></label>
        {([['omegaM','Ωₘ',.15,.5,.01],['h0','H₀ (km/s/Mpc)',55,85,1],['w0','w₀',-1.5,-.5,.05],['wa','wₐ',-1,1,.05]] as const).map(([id,label,min,max,step])=><label key={id}>{({omegaM:pt?'Fração de matéria':'Matter fraction',h0:pt?'Expansão atual':'Expansion today',w0:pt?'Energia escura hoje (pressão/densidade)':'Dark energy today (pressure/density)',wa:pt?'Variação da energia escura':'Dark energy evolution'})[id]}: {f(model[id])}
          <input type="range" aria-label={label} min={min} max={max} step={step} value={model[id]} onChange={e=>setModel({...model,[id]:Number(e.target.value)})}/></label>)}
      </div></div>
      <aside><table className="lab-table"><caption>{pt?'Previsões para redshift':'Predictions at redshift'} {f(point.z)}</caption><thead><tr><th>{pt?'Grandeza':'Quantity'}</th><th>{pt?'Constante':'Constant'}</th><th>{pt?'Variável':'Evolving'}</th></tr></thead>
      <tbody>{rows.map(([label,a,b])=><tr key={label}><th scope="row">{label}</th><td>{f(a,3)}</td><td>{f(b,3)}</td></tr>)}</tbody></table>
      <p className="lab-reading">{pt?'Diferença na expansão':'Expansion difference'} = {f(point.residual,3)}%</p>
      <details><summary>{pt?'Modelo físico e parâmetros':'Physical model and parameters'}</summary><p>{pt?'Geometria plana, matéria e energia escura. CPL usa w(a) = w₀ + wₐ(1 − a). A diferença percentual usa ΛCDM como referência.':'Flat geometry, matter and dark energy. CPL uses w(a) = w₀ + wₐ(1 − a). The percentage difference is relative to ΛCDM.'}</p></details>
      <p className="lab-sources"><a href="https://arxiv.org/abs/astro-ph/9905116">{pt?'Distâncias · Hogg':'Distances · Hogg'}</a> · <a href="https://arxiv.org/abs/astro-ph/0208512">CPL · Linder</a></p>
      <div className="experiment-tools"><button type="button" onClick={saveCsv}>{pt?'Exportar dados (CSV)':'Export data (CSV)'}</button>
      <button type="button" onClick={()=>exportModels(false)}>{pt?'Capturar figura':'Save figure'} · SVG</button>
      <button type="button" onClick={()=>exportModels(true)}>PNG</button></div>
      {captureError && <span role="status">{pt?'Falha na captura.':'Capture failed.'}</span>}</aside></div>
    {desi && <details className="residual-disclosure" onToggle={e=>setShowResiduals(e.currentTarget.open)}>
      <summary>{pt?'Resíduos das 13 medidas BAO do DESI':'Residuals of the 13 DESI BAO measurements'}</summary>
      {showResiduals && <BaoResiduals locale={locale} model={model}/>}
    </details>}
  </section>;
}
