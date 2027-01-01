'use client';

import {useState, type CSSProperties, type KeyboardEvent} from 'react';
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
  function move(event:KeyboardEvent<HTMLButtonElement>,index:number) {
    const next = {ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:points.length-1};
    if (!Object.hasOwn(next,event.key)) return;
    event.preventDefault();
    const target = (next[event.key as keyof typeof next]+points.length)%points.length;
    event.currentTarget.parentElement?.querySelectorAll('button')[target]?.focus({preventScroll:true});
  }
  return <figure className={styles.plot} data-burst>
    <figcaption>{pt?'Excesso de contagem no GBM':'Excess count rate in GBM'} <span>{pt?'Intervalo simultâneo de 95%':'Simultaneous 95% CI'}</span></figcaption>
    <div className={styles.axes}>
      {[30,20,10,0].map(tick=><div key={tick} style={{top:y(tick)+'%'}} aria-hidden="true">{tick}%</div>)}
      <div className={styles.points} role="group" aria-label={pt?'Perfis de pulsos. Use as setas para comparar.':'Pulse profiles. Use the arrow keys to compare.'} style={{'--profiles':points.length,'--profile':active,'--excess':y(current.excess)+'%'} as CSSProperties} onPointerMove={event=>{
        const {left,width}=event.currentTarget.getBoundingClientRect();
        select(Math.max(0,Math.min(points.length-1,Math.floor((event.clientX-left)*points.length/width))));
      }}>
        {points.map((p,i)=>
          <button type="button" key={i} aria-pressed={i===active} aria-label={`${pt?'Perfil':'Profile'} ${profile(i)} · ${fmt(p.excess)}% (${fmt(p.low)}–${fmt(p.high)}%)`}
            onKeyDown={event=>move(event,i)} onPointerDown={()=>select(i)} onFocus={()=>select(i)} onClick={()=>select(i)}>
            <i style={{top:y(p.high)+'%',height:(p.high-p.low)/30*100+'%'}}/>
            <b style={{top:y(p.excess)+'%'}}/>
            <span>{profile(i)}</span>
          </button>)}
      </div>
    </div>
    <output aria-atomic="true">
      <span>{pt?'Perfil':'Profile'} {profile(active)}</span>
      <b>+{fmt(current.excess)}%</b>
      <span>{pt?'Intervalo':'Interval'} {fmt(current.low)}–{fmt(current.high)}%</span>
    </output>
    <p>{pt
      ? `Se a maior taxa ao lado do pulso valesse 100, a taxa no centro valeria ${fmt(100+current.excess)}. A barra vertical mostra a incerteza.`
      : `On a scale where the higher of the two neighbouring rates is 100, the central rate is ${fmt(100+current.excess)}. The vertical line shows the uncertainty.`}</p>
    <details className={styles.data}>
      <summary>{pt?'Comparar todos os perfis':'Compare all profiles'}</summary>
      <table>
        <caption>{pt?'Excesso de contagem e intervalo simultâneo de 95%, por ordem da estatística de teste.':'Count rate excess and simultaneous 95% interval, ranked by test statistic.'}</caption>
        <thead><tr><th scope="col">{pt?'Perfil':'Profile'}</th><th scope="col">{pt?'Excesso':'Excess'}</th><th scope="col">{pt?'Intervalo':'Interval'}</th></tr></thead>
        <tbody>{points.map((p,i)=><tr key={i} aria-current={i===active ? 'true' : undefined}>
          <th scope="row">{profile(i)}</th><td>+{fmt(p.excess)}%</td><td>{fmt(p.low)}–{fmt(p.high)}%</td>
        </tr>)}</tbody>
      </table>
    </details>
  </figure>;
}
