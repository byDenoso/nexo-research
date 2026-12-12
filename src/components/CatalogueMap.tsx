'use client';

import {Arrow} from '@/components/Arrow';
import Link from 'next/link';
import {useState} from 'react';
import {D, tr} from '@/lib/dict';
import type {Locale} from '@/lib/i18n';
import type {Line} from '@/lib/schemas';
import {href} from '@/lib/seo';
import type {FamilyRow} from './ResultsBrowser';
import styles from './CatalogueMap.module.css';

const LINES = Object.keys(D.lines.items) as Line[];
const SHORT: Record<Line, [string, string]> = {expansion: ['Energia escura', 'Dark energy'], models: ['Modelos', 'Models'], probes: ['CMB e BAO', 'CMB and BAO'], galaxies: ['Galáxias', 'Galaxies'], 'local-group': ['Grupo Local', 'Local Group'], anomalies: ['Anomalias', 'Anomalies'], reproducibility: ['Reprodução', 'Reproduction']};

export function CatalogueMap({rows, locale}: {rows: FamilyRow[]; locale: Locale}) {
  const pt = locale === 'pt';
  const [slug, select] = useState('');
  const [pinned, pin] = useState(false);
  function pick(slug:string) {
    select(slug); pin(true);
    if(!matchMedia('(max-width: 50rem)').matches)return;
    requestAnimationFrame(()=>{
      const reading=document.getElementById('map-reading');
      const filters=document.querySelector('.results-filters');
      if(!reading || !filters)return;
      const top=Math.max(filters.getBoundingClientRect().bottom,document.querySelector('.site-header')?.getBoundingClientRect().bottom??0)+14;
      const delta=reading.getBoundingClientRect().top-top;
      if(delta<0)window.scrollBy({top:delta,behavior:'instant'});
    });
  }
  const active = rows.find(row => row.slug === slug) ?? rows[0]!;
  const max = Math.max(1,...rows.map(row => row.recordCount));
  return <section className={styles.map} aria-labelledby="catalogue-map-title">
    <div className={styles.panel}>
      <h2 id="catalogue-map-title">{pt ? 'Mapa das perguntas' : 'Research map'}</h2>
      <p>{pt ? 'Selecione um ponto para fixar a pergunta. O tamanho indica a quantidade de registros. O tracejado indica um resultado negativo no grupo.' : 'Select a point to pin a question. Size shows the record count. A dashed outline marks a negative result in the group.'}</p>
      <div id="map-reading" className={styles.reading} aria-live="polite" aria-atomic="true">
        <Link prefetch={false} href={href(locale, '/results/families/'+active.slug)}><span key={active.slug}>{active.title} <Arrow /></span></Link>
        <span>{active.recordCount} {pt ? (active.recordCount===1?'registro':'registros') : (active.recordCount===1?'record':'records')}</span>
        {pinned && <button className={styles.release} type="button" onClick={()=>pin(false)}>
          {pt ? 'Desafixar pergunta' : 'Unpin question'}
        </button>}
      </div>
    </div>
    <div className={styles.lines}>
      {LINES.map(line => {
        const group = rows.filter(row => row.lines[0] === line);
        return group.length ? <div className={styles.line} key={line}>
          <span>{SHORT[line][pt?0:1]}</span>
          <div>{group.map(row => <button key={row.slug} type="button" aria-label={row.title+' · '+row.recordCount}
            aria-pressed={active.slug===row.slug} aria-controls="map-reading"
            onFocus={event=>{if(!pinned && event.currentTarget.matches(':focus-visible')) select(row.slug);}}
            onClick={()=>pick(row.slug)}
            onPointerEnter={e=>{if(!pinned && e.pointerType==='mouse')select(row.slug)}}>
            <i data-negative={row.negative} style={{width:12+23*Math.sqrt(row.recordCount/max)}} />
          </button>)}</div>
        </div> : null;
      })}
    </div>
  </section>;
}
