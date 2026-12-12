'use client';

import {useEffect, useRef, useState} from 'react';
import type {Locale} from '@/lib/i18n';
import {bands, clamp, instruments, spectra, type Band, type Instrument, type Spectrum} from '@/lib/sky-atlas';
import series from '../../public/observatory/sky/spectra.json';
import {captureSvg, csvDownload} from './experiments/download';
import s from './SkyAtlas.module.css';

const data = {TT:bands(series.TT), TE:bands(series.TE), EE:bands(series.EE)};
const names = {Planck:'Planck 2018', ACT:'ACT DR6', SPT:'SPT-3G D1'};
const hints = {
  TT:['Temperatura. Os picos mostram em quais escalas angulares as variações de temperatura têm maior potência.','Temperature. Peaks show which angular scales carry more power in temperature fluctuations.'],
  TE:['Temperatura e polarização E. Os valores negativos indicam anticorrelação nessa escala angular.','Temperature and E-mode polarisation. Negative values indicate anticorrelation on that angular scale.'],
  EE:['Polarização E. Os picos revelam escalas características no padrão de polarização da luz.','E-mode polarisation. The peaks reveal characteristic scales in the polarisation pattern of the light.'],
};
const ranges = [[0,2500],[2500,5000],[0,5000]] as const;
const colours = {Planck:'var(--planck)', ACT:'var(--act)', SPT:'var(--spt)'};
function Mark({name,x=0,y=0,r=3}:{name:Instrument;x?:number;y?:number;r?:number}) {
  if(name==='Planck') return <circle cx={x} cy={y} r={r}/>;
  if(name==='ACT') return <rect x={x-r} y={y-r} width={2*r} height={2*r}/>;
  return <path d={'M'+x+' '+(y-r*1.35)+'l'+r*1.25+' '+r*2.35+'h'+(-r*2.5)+'Z'}/>;
}
export function MicrowaveSpectra({locale}:{locale:Locale}) {
  const pt=locale==='pt';
  const svg = useRef<SVGSVGElement>(null);
  const [small,compact]=useState(false);
  const [pol,polarisation]=useState<Spectrum>('TT');
  const [range,windowIndex]=useState(0);
  const [hidden,hide]=useState<Instrument[]>([]);
  const [picked,pick]=useState<Band>();
  const [saving,save]=useState<'idle'|'busy'|'error'>('idle');
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>compact(entry!.contentRect.width<615));
    observer.observe(svg.current!);
    return ()=>observer.disconnect();
  },[]);
  const maxEll=pol==='TT'?5000:8000;
  const minX=ranges[range]![0], maxX=range===0?2500:maxEll;
  const available=data[pol].filter(p=>p.ell>=minX && p.ell<=maxX);
  const visible=available.filter(p=>!hidden.includes(p.instrument));
  const low=Math.min(0,...visible.map(p=>p.power-p.minus));
  const high=Math.max(0,...visible.map(p=>p.power+p.plus));
  const step=[.2,.5,1,2,5,10,20,25,40,50,100,200,500,1000,1500,2000].find(a=>(high-low)/a<=6)!;
  const minY=Math.floor(low/step)*step,maxY=Math.ceil(high/step)*step;
  const width=small?355:960, height=small?310:368, left=small?49:68, right=width-23, bottom=height-52;
  const X=(ell:number)=>left+(ell-minX)*(right-left)/(maxX-minX);
  const Y=(v:number)=>bottom-(bottom-30)*(v-minY)/(maxY-minY);
  const selected= picked && visible.includes(picked) ? picked : visible.reduce((best,p)=>p.power>best.power?p:best);
  const index=visible.indexOf(selected);
  const fmt=(n:number)=>n.toLocaleString(pt?'pt-BR':'en',{maximumFractionDigits:4,useGrouping:false});
  const scale=small?1:1.2;
  const ticks = Array.from({length:Math.round((maxY-minY)/step)+1},(_,i)=>minY+i*step);
  const xstep=maxX===8000?(small?2000:1000):small?1000:500;
  const xticks=Array.from({length:1+Math.floor((maxX-minX)/xstep)},(_,i)=>minX+i*xstep);
  if(xticks.at(-1)!<maxX) xticks.push(maxX);
  const title=(pt?'Espectro angular ':'Angular spectrum ')+pol+' · Dℓ (µK²)';
  const shown=instruments.filter(n=>visible.some(p=>p.instrument===n));
  function inspect(e:React.PointerEvent<SVGSVGElement>){
    const r=e.currentTarget.getBoundingClientRect();
    const px=(e.clientX-r.left)*width/r.width,py=(e.clientY-r.top)*height/r.height;
    const distance=(p:Band)=>(X(p.ell)-px)**2+(Y(p.power)-py)**2;
    pick(visible.reduce((a,b)=>distance(a)<distance(b)?a:b));
  }
  function move(n:number){pick(visible[clamp(n,0,visible.length-1)])}
  const filename='NEXO-CMB-'+pol+'-'+minX+'-'+maxX+'-'+shown.join('-');
  async function exportPlot(png:boolean) {
    save('busy');
    try {
      await captureSvg(svg.current!,filename,{png,source:'NASA LAMBDA · 2026-02',
        caption:shown.map(n=>({Planck:'● ',ACT:'■ ',SPT:'▲ '}[n])+names[n]).join(' / ')+(pt?' · Barras de incerteza publicadas':' · Published error bars')});
      save('idle');
    } catch {save('error')}
  }
  return <section id="espectros" className={s.section} aria-labelledby="spectra-title">
    <div className={s.head}>
      <div><small>{pt?'Potência angular':'Angular power'}</small>
        <h2 id="spectra-title">{pt?'O que muda com a escala?':'What changes with scale?'}</h2></div>
      <p>{pt?'Cada ponto resume uma medição. À direita estão os detalhes menores do céu. Selecione um ponto para ler o valor e as incertezas publicadas.':'Each point summarises a measurement. Smaller features lie to the right. Select a point to read its value and published uncertainties.'}</p>
    </div>
    <div className={s.bar}>
      <div className={s.switch} role="group" aria-label={pt?'Espectro':'Spectrum'}>
        {spectra.map(p=><button key={p} aria-pressed={p===pol} onClick={()=>{polarisation(p);pick(undefined)}}>{p}</button>)}
      </div>
      <div className={s.switch} role="group" aria-label={pt?'Intervalo de multipolos':'Multipole range'}>
        {['ℓ ≤ 2500','ℓ > 2500',pt?'Tudo':'All'].map((t,i)=><button key={i} aria-pressed={i===range}
          onClick={()=>{windowIndex(i);hide([]);pick(undefined)}}>{t}</button>)}
      </div>
    </div>
    <p className={s.hint}>{hints[pol][pt?0:1]}</p>
    <div className={s.legend} role="group" aria-label={pt?'Séries visíveis':'Visible series'}>
      {instruments.map(n=>{
        const present=available.some(p=>p.instrument===n);
        const on=shown.includes(n);
        return <button key={n} disabled={!present} aria-pressed={on} aria-disabled={on&&shown.length===1}
          onClick={()=>{if(!on||shown.length>1) hide(on?[...hidden,n]:hidden.filter(t=>t!==n))}}>
          <svg width="18" height="18" aria-hidden="true" fill={colours[n]}><Mark name={n} x={9} y={9} r={5}/></svg>
          {names[n]}{!present && <small>{pt?'fora da faixa':'out of range'}</small>}
        </button>
      })}
    </div>
    <svg className={s.plot} ref={svg} role="img" aria-label={title} viewBox={'0 0 '+width+' '+height}
      onPointerDown={inspect} onPointerMove={e=>{if(e.pointerType==='mouse') inspect(e)}}>
      <g fill="currentColor" fontSize={13*scale} fontFamily="monospace">
        <text x={left} y="16">{pol} · Dℓ (µK²)</text>
        <text textAnchor="middle" x={(left+right)/2} y={height-7}>{pt?'Multipolo ℓ':'Multipole ℓ'}</text>
        {ticks.map(t=><g key={t}>
          <path d={'M'+left+' '+Y(t)+'H'+right} stroke="currentColor" strokeOpacity={t===0 ? .58 : .17}/>
          <text x={left-9} y={Y(t)+5} textAnchor="end">{fmt(t)}</text>
        </g>)}
        {xticks.map(t=><text key={t} x={X(t)} y={bottom+22} textAnchor="middle">{t}</text>)}
      </g>
      <g key={pol+range} className={s.marks}>
        {visible.map(p=><g key={p.instrument+p.ell} fill={colours[p.instrument]}>
          <path d={'M'+X(p.ell)+' '+Y(p.power-p.minus)+'V'+Y(p.power+p.plus)} stroke={colours[p.instrument]} strokeWidth={1.3*scale}/>
          <Mark name={p.instrument} x={X(p.ell)} y={Y(p.power)} r={small?2.1:3.4}/>
        </g>)}
      </g>
      <circle cx={X(selected.ell)} cy={Y(selected.power)} r={small?6:9} fill="none" stroke="currentColor" strokeWidth="1.8"/>
    </svg>
    <div className={s.reading}>
      <output aria-live="off"><b>{names[selected.instrument]} · {pol} · ℓ {fmt(selected.ell)}</b>
        <span>Dℓ = {fmt(selected.power)} {selected.minus===selected.plus?'± '+fmt(selected.plus):'−'+fmt(selected.minus)+' / +'+fmt(selected.plus)} µK²</span>
      </output>
      <label>{pt?'Medição':'Measurement'} {index+1} / {visible.length}
        <input type="range" min="0" max={visible.length-1} value={index} onChange={e=>move(Number(e.target.value))}
          aria-valuetext={names[selected.instrument]+' · ℓ '+fmt(selected.ell)+' · '+fmt(selected.power)+' −'+fmt(selected.minus)+' +'+fmt(selected.plus)+' µK²'}/>
      </label>
    </div>
    <div className={s.bar}>
      <div className={s.switch} role="group" aria-label={pt?'Exportar seleção':'Export selection'}>
        <button onClick={()=>csvDownload(filename,[['source','spectrum','ell','Dl_uK2','sigma_minus_uK2','sigma_plus_uK2'],
          ...visible.map(p=>[names[p.instrument],pol,p.ell,p.power,p.minus,p.plus])])}>CSV</button>
        {['SVG','PNG'].map(f=><button key={f} disabled={saving==='busy'} onClick={()=>exportPlot(f==='PNG')}>{f}</button>)}
      </div>
      <span className={s.source}>NASA LAMBDA · <a href="https://lambda.gsfc.nasa.gov/education/lambda_graphics/more/tt_spectrum_source.html">TT</a> · <a href="https://lambda.gsfc.nasa.gov/education/lambda_graphics/more/te_spectrum_source.html">TE / EE</a></span>
    </div>
    {saving==='error' && <p role="alert">{pt?'Falha ao exportar. Tente CSV.':'Export failed. Try CSV.'}</p>}
    <p className={s.note}>{pt?'Os espectros usam os levantamentos publicados, com cobertura e processamento próprios. O recorte acima serve para comparação visual. As barras mostram as incertezas individuais e a tabela não inclui a covariância completa para um ajuste conjunto.':'Spectra come from published surveys with their own sky coverage and processing. The field above is for visual comparison. Bars show individual uncertainties. Full covariance for joint fitting is unavailable in this table.'}</p>
    <details className={s.methods}><summary>{pt?'Definição e versões dos dados':'Definition and releases'}</summary>
      <p>Dℓ = ℓ(ℓ + 1) Cℓ / (2π). {pt?'Planck 2018, ACT DR6 e SPT-3G D1. A tabela de fevereiro de 2026 do NASA LAMBDA reúne medidas da CMB com tratamento das emissões de primeiro plano. As imagens usam outras versões, incluindo o SPT-SZ.':'Planck 2018, ACT DR6 and SPT-3G D1. NASA LAMBDA’s February 2026 compilation contains CMB measurements with foreground treatment. The maps use different releases, including SPT-SZ.'}</p>
      <a href="/observatory/sky/spectra.json" download>{pt?'Baixar todos os espectros (JSON)':'Download all spectra (JSON)'}</a>
    </details>
  </section>;
}
