'use client';
import {FigureExport} from './FigureExport';
import {useState} from 'react';
import type {Locale} from '@/lib/i18n';
export function RedshiftPlot({rows, locale}: {rows:{label:string;values:(number|undefined)[];removed?:(number|undefined)[]}[];locale:Locale}) {
 const [selected,select]=useState<number|null>(null),[emphasis,highlight]=useState<number|null>(null);
 const [reading,inspect]=useState('');
 const pt=locale==='pt';
 const [step,showStep]=useState(1);
 const active=rows[step]!;
 const change=new Intl.NumberFormat(pt?'pt-BR':'en',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1,signDisplay:'exceptZero'});
 const keyButton=(id:number,name:string)=><button type="button" aria-pressed={selected===id} onClick={()=>select(selected===id?null:id)} onFocus={()=>highlight(id)} onBlur={()=>highlight(null)} onMouseEnter={()=>highlight(id)} onMouseLeave={()=>highlight(null)}><i className={'nx-swatch '+(id===0?'nx-solid':'nx-hatched')}/>{name}</button>;
 const missing=locale==='pt'?'Sem ajuste':'No fit';
 const number=new Intl.NumberFormat(locale==='pt'?'pt-BR':'en',{minimumFractionDigits:2,maximumFractionDigits:2});
 const ticks=[0,2,4,6,8,10], maximum=10;
 return (      <div className="nx-plot motion-reveal" data-emphasis={emphasis ?? selected ?? "both"}>
        <div className="cut-guide">
          <div role="group" aria-label={pt?'Comparar cortes com a amostra completa':'Compare cuts with the full sample'}>
            {rows.map((row,i)=><button type="button" key={row.label} aria-pressed={i===step}
              title={row.label} aria-controls="cut-comparison"
              onClick={()=>{showStep(i);inspect('');}}>
              {i===0 ? (pt?'Completa':'Full') : (pt?'Corte ':'Cut ')+i}
            </button>)}
          </div>
          <div id="cut-comparison" role="status" aria-atomic="true">
            <div key={step}>
              <p>{active.removed ? (pt?'Sem ':'Excluding ')+active.label : active.label} · {pt?'Δχ² em relação à amostra completa':'Δχ² relative to full sample'}</p>
              <div>{active.values.map((v,i)=>{
                const removed=active.removed?.[i];
                return <span key={i}>{i===0?'DES-SN5YR':'Union3'} <b>{removed!=null?change.format(-removed):v==null?missing:'Δχ² = '+number.format(v)}</b></span>;
              })}</div>
            </div>
          </div>
        </div>
        <div className="nx-plot-legend">
          {keyButton(0,"DES-SN5YR")}
          {keyButton(1,"Union3")}
        </div>
        <div className="nx-plot-axis">
          <span>{locale==='pt'?'Ganho · Δχ²':'Gain · Δχ²'}</span>
          <div>{ticks.map(tick => <span key={tick}>{tick}</span>)}</div>
        </div>
        {rows.map((row, index) => (
          <div key={row.label} className={`nx-plot-row${index === step ? ' nx-plot-emphasis' : ''}`}>
            <div className="nx-plot-label">{row.label}</div>
            <div className="nx-plot-pair">
              {row.values.map((value, series) => {
                const detail=[series===0?'DES-SN5YR':'Union3',row.label,value==null?missing:'Δχ² = '+number.format(value)].join(' · ');
                return (
                <button type="button" aria-label={detail} className="nx-plot-track"
                  onClick={()=>{inspect(detail); select(series); showStep(index);}} onFocus={()=>inspect(detail)} data-series={series} key={series} title={detail} onMouseEnter={()=>{highlight(series);inspect(detail);}} onMouseLeave={()=>highlight(null)}>
                  {value == null
                    ? <span className="nx-plot-missing">{missing}</span>
                    : <><span className={series === 0 ? 'nx-solid' : 'nx-hatched'} style={{width: `${value / maximum * 100}%`}} /><b>{number.format(value)}</b></>}
                </button>
              );})}
            </div>
          </div>
        ))}
        <p className="plot-reading" role="status">{reading || (pt?'Selecione uma barra para ler o ajuste.':'Select a bar to inspect the fit.')}</p>
        <FigureExport analysis="T-05ae703af393" figureId="redshift-delta-chi2" locale={locale} title={pt?'Ganho de ajuste por corte · Δχ²':'Fit improvement by cut · Δχ²'}
          note={pt?'DESI DR2 BAO · Ωₘ = 0,30 ± 0,01. Cada faixa de redshift é retirada separadamente.':'DESI DR2 BAO · Ωₘ = 0.30 ± 0.01. Each redshift interval is removed separately.'}
          source="DES-SN5YR × Union3 · byDenoso/nexo-analyses · 95bd99da855f"
          points={rows.flatMap(r=>r.values.map((value,i)=>({value, label:(i===0?'DES-SN5YR':'Union3')+' · '+r.label,second:i===1,selected:selected===i})))} />
      </div>
);
}
