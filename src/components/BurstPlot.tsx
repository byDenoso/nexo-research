'use client';

import {useState, type CSSProperties} from 'react';
import type {Locale} from '@/lib/i18n';
import {number} from '@/lib/astro-week';
import styles from './NewResults.module.css';

type Point={excess:number;low:number;high:number};

export function BurstPlot({points,locale}:{points:Point[];locale:Locale}) {
  const pt=locale==='pt';
  const [active,select]=useState(0);
  const current=points[active]!;
  const fmt=(value:number)=>number(value,locale,2);
  const profile=(i:number)=>String(i+1).padStart(2,'0');
  const y=(value:number)=>100-value/30*100;
  return <figure className={styles.plot} data-burst>
    <figcaption>{pt?'Excesso de contagem no GBM':'GBM count rate excess'} <span>{pt?'IC simultâneo de 95%':'Simultaneous 95% CI'}</span></figcaption>
    <div className={styles.axes}>
      {[30,20,10,0].map(tick=><div key={tick} style={{top:y(tick)+'%'}} aria-hidden="true">{tick}%</div>)}
      <div className={styles.points} style={{'--profiles':points.length,'--profile':active,'--excess':y(current.excess)+'%'} as CSSProperties} onPointerMove={event=>{
        const {left,width}=event.currentTarget.getBoundingClientRect();
        select(Math.max(0,Math.min(points.length-1,Math.floor((event.clientX-left)*points.length/width))));
      }}>
        {points.map((p,i)=>
          <button type="button" key={i} aria-pressed={i===active} aria-label={`${pt?'Perfil':'Profile'} ${profile(i)} · ${fmt(p.excess)}% (${fmt(p.low)}–${fmt(p.high)}%)`}
            onPointerDown={()=>select(i)} onFocus={()=>select(i)} onClick={()=>select(i)}>
            <i style={{top:y(p.high)+'%',height:(p.high-p.low)/30*100+'%'}}/>
            <b style={{top:y(p.excess)+'%'}}/>
            <span>{profile(i)}</span>
          </button>)}
      </div>
    </div>
    <output><b>+{fmt(current.excess)}%</b><span>{fmt(current.low)}–{fmt(current.high)}%</span></output>
    <p>{pt?'Taxa central em relação à maior taxa dos dois intervalos adjacentes.':'Central rate relative to the higher of the two adjacent rates.'}</p>
  </figure>;
}
