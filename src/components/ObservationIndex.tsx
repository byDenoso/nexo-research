'use client';

import {useState} from 'react';
import Link from 'next/link';
import type {Locale} from '@/lib/i18n';
import {Arrow} from './Arrow';
import styles from './ObservationIndex.module.css';

export function ObservationIndex({locale}:{locale:Locale}) {
  const pt=locale==='pt';
  const [map,select]=useState(0);
  const entries=[
    {id:'estruturas',name:'DESI × eROSITA',src:'/observatory/frame-dark-1200.webp',
      title:pt?'Como as galáxias se distribuem no espaço?':'How are galaxies distributed in space?',
      description:pt?'Gire o mapa e mude o intervalo de redshift para explorar outra seleção do DESI, com 143.633 galáxias e 941 grupos e aglomerados do eROSITA.':'Rotate the map and adjust the redshift interval to explore a different DESI sample with 143,633 galaxies and 941 eROSITA groups and clusters.',
      credit:'DESI DR1 · eROSITA eRASS1'},
    {id:'cmb',name:'Planck',src:'/imagery/responsive/planck-preview.webp',
      title:pt?'O que varia no céu de micro-ondas?':'What varies across the microwave sky?',
      description:pt?'Compare as pequenas diferenças de temperatura da radiação cósmica de fundo. No observatório, gire a esfera e examine os resíduos de emissão da Via Láctea.':'Compare small variations in the temperature of the cosmic microwave background. Rotate the sphere to inspect residual emission from the Milky Way.',
      credit:'ESA / Planck · SMICA 2015'}
  ];
  const item=entries[map]!;
  return <section className={styles.band} aria-labelledby="observing-title">
    <div className={'wrap '+styles.inner}>
      <div className={styles.lead}>
        <h2 id="observing-title">{pt?'Observatórios':'Observatories'}</h2>
        <div className={styles.tabs} role="group" aria-label={pt?'Escolha o mapa':'Choose a map'}>
          {entries.map((e,i)=><button type="button" key={e.id} aria-pressed={i===map} onClick={()=>select(i)}>{e.name}</button>)}
        </div>
      </div>
      <div className={styles.frame}>
        <img key={item.id} src={item.src} loading="lazy" alt={item.name} width="1200" height="600"/>
        <small>{item.credit}</small>
      </div>
      <div className={styles.notes}>
        <div aria-live="polite" aria-atomic="true"><div key={item.id}><h3>{item.title}</h3><p>{item.description}</p></div></div>
        <Link prefetch={false} href={'/'+locale+'/observatorio#'+item.id}>{pt?'Explorar o mapa':'Explore the map'} <Arrow/></Link>
      </div>
    </div>
  </section>;
}
