'use client';

import {useState} from 'react';
import styles from './ResultPointExplorer.module.css';
import type {Locale} from '@/lib/i18n';
import {scientificMinus} from '@/lib/format';
import {visualText} from '@/lib/visual-language';

type Point = {label:string; y:number; low?:number; high?:number};

// Selection uses the recorded series verbatim; a zero-centred scale preserves sign.
export function ResultPointExplorer({points,locale,unit}:{points:Point[];locale:Locale;unit:string}) {
  const pt=locale==='pt', [index,setIndex]=useState(0), point=points[index]!;
  const max=Math.max(1e-20,...points.flatMap(p=>[Math.abs(p.y),Math.abs(p.low??p.y),Math.abs(p.high??p.y)]));
  const position=(v:number)=>200+174*v/max;
  const number = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB', {maximumFractionDigits: 8});
  const format = (value: number) => scientificMinus(number.format(value));
  const label=visualText(point.label,locale);
  return <div className={styles.explorer}>
    {points.length>1&&<label>{pt?'Selecione uma medida':'Select a measurement'} <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{points.map((p,i)=><option key={i} value={i}>{visualText(p.label,locale)}{points.filter(q=>q.label===p.label).length>1?` · ${i+1}`:''}</option>)}</select></label>}
    <svg viewBox="0 0 400 74" role="img" aria-label={`${label} · ${format(point.y)}${unit}`}>
      <line x1="26" x2="374" y1="30" y2="30" stroke="var(--line)" strokeWidth="3"/>
      <line x1="200" x2="200" y1="12" y2="50" stroke="currentColor" strokeWidth="1"/>
      <line x1="200" x2={position(point.y)} y1="30" y2="30" stroke="var(--accent)" strokeWidth="7" strokeLinecap="round"/>
      {point.low!==undefined&&point.high!==undefined&&<g stroke="currentColor" strokeWidth="2"><line x1={position(point.low)} x2={position(point.high)} y1="30" y2="30"/><path d={`M${position(point.low)} 24v12 M${position(point.high)} 24v12`}/></g>}
      <circle cx={position(point.y)} cy="30" r="5" fill="var(--accent)" stroke="currentColor"/>
      <g fill="currentColor" fontSize="12"><text x="26" y="65" textAnchor="middle">{format(-max)}</text><text x="200" y="65" textAnchor="middle">0</text><text x="374" y="65" textAnchor="middle">{format(max)}</text></g>
    </svg>
    <p role="status">{label}: <strong>{format(point.y)}{unit}</strong></p>
  </div>;
}
