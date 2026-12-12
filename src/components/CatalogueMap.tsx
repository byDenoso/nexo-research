'use client';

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
  const active = rows.find(row => row.slug === slug) ?? rows[0]!;
  const max = Math.max(1,...rows.map(row => row.recordCount));
  return <section className={styles.map} aria-labelledby="catalogue-map-title">
    <div className={styles.panel}>
      <h2 id="catalogue-map-title">{pt ? 'Mapa das perguntas' : 'Research map'}</h2>
      <p>{pt ? 'Selecione um ponto para ver a pergunta. O tamanho indica o número de registros. O contorno tracejado indica um resultado negativo.' : 'Select a point to read a question. Size shows the record count. A dashed outline marks a negative result.'}</p>
      <div className={styles.reading} aria-live="polite">
        <Link prefetch={false} href={href(locale, '/results/families/'+active.slug)}><span key={active.slug}>{active.title} →</span></Link>
        <span>{active.recordCount} {pt ? (active.recordCount===1?'registro':'registros') : (active.recordCount===1?'record':'records')}</span>
      </div>
    </div>
    <div className={styles.lines}>
      {LINES.map(line => {
        const group = rows.filter(row => row.lines[0] === line);
        return group.length ? <div className={styles.line} key={line}>
          <span>{SHORT[line][pt?0:1]}</span>
          <div>{group.map(row => <button key={row.slug} type="button" aria-label={row.title+' · '+row.recordCount}
            aria-pressed={active.slug===row.slug} onFocus={()=>select(row.slug)} onClick={()=>select(row.slug)}
            onPointerEnter={e=>{if(e.pointerType==='mouse')select(row.slug)}}>
            <i data-negative={row.negative} style={{width:12+23*Math.sqrt(row.recordCount/max)}} />
          </button>)}</div>
        </div> : null;
      })}
    </div>
  </section>;
}
