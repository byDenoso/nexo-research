'use client';

import {useState} from 'react';
import type {Plate} from '@/lib/figure-plate';
import {savePlate} from './experiments/download';

export function FigureExport(props: Plate) {
  const [state,setState]=useState<'idle'|'busy'|'failed'>('idle');
  const pt=props.locale==='pt';
  async function save(png:boolean) {
    setState('busy');
    try {
      const {plateSvg}=await import('@/lib/figure-plate');
      const url='https://nexoresearch.org'+location.pathname;
      await savePlate(plateSvg(props,url),'NEXO-'+location.pathname.split('/').at(-1),png);
      setState('idle');
    } catch { setState('failed'); }
  }
  return <div className="figure-tools" role="group" aria-label={pt?'Exportar figura':'Export figure'} aria-busy={state==='busy'}>
    <span>NEXO Research Institute</span>
    <button type="button" disabled={state==='busy'} onClick={()=>save(false)}>SVG</button>
    <button type="button" disabled={state==='busy'} onClick={()=>save(true)}>PNG</button>
    {state==='failed' && <small role="alert">{pt?'Falha na exportação. Tente o formato SVG.':'Export failed. Try SVG.'}</small>}
  </div>;
}
