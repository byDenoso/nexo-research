'use client';

import {useState} from 'react';
import Link from 'next/link';
import type {Locale} from '@/lib/i18n';
import {FieldPreview} from './FieldSurface';
import {Arrow} from './Arrow';
import styles from './ObservationIndex.module.css';

export function ObservationIndex({locale}:{locale:Locale}) {
  const pt=locale==='pt';
  const [selection, select] = useState({map:0, switched:false, backward:false});
  const {map, switched, backward} = selection;
  function choose(next: number) {
    select(current => next === current.map ? current : {map:next, switched:true, backward:next < current.map});
  }
  const entries=[
    {id:'estruturas',name:'DESI × eROSITA',src:'/observatory/frame-dark-1200.webp',
      title:pt?'Estrutura em grande escala':'Large-scale structure',
      description:pt?'143.633 galáxias do DESI e 941 grupos e aglomerados do eROSITA. Seleção por redshift.':'143,633 DESI galaxies and 941 eROSITA groups and clusters. Redshift selection.',
      credit:'DESI DR1 · eROSITA eRASS1'},
    {id:'cmb',name:'Planck',src:'/imagery/responsive/planck-preview.webp',
      title:pt?'Radiação cósmica de fundo':'Cosmic microwave background',
      description:pt?'Anisotropias de temperatura e resíduos de emissão da Via Láctea.':'Temperature anisotropies and residual emission from the Milky Way.',
      credit:'ESA / Planck · SMICA 2015'},
    {id:'campo-cmb',name:'ACT × SPT',src:'/observatory/sky/spt-fine.png',
      title:pt?'Campos comuns da CMB':'Overlapping CMB fields',
      description:pt?'Mapas de Planck, ACT e SPT. Espectros de temperatura e polarização.':'Planck, ACT and SPT maps. Temperature and polarisation spectra.',
      credit:pt?'SPT-SZ · 150 GHz · detalhes finos':'SPT-SZ · 150 GHz · fine structure'},
    {id:'grupo-local',name:pt?'Grupo Local':'Local Group',src:'/observatory/sky/laniakea.svg',
      title:pt?'Via Láctea e satélites':'Milky Way and satellites',
      description:pt?'Distribuição espacial das galáxias do Grupo Local e posição da Via Láctea em Laniakea.':'Spatial distribution of Local Group galaxies and the Milky Way’s position in Laniakea.',
      credit:'Laniakea · Cosmicflows-4 · Giani et al.'}
  ];
  const item=entries[map]!;
  return <section className={styles.band} aria-labelledby="observing-title">
    <div className={'wrap '+styles.inner}>
      <div className={styles.lead}>
        <div className={styles.heading}>
          <h2 id="observing-title">{pt?'Observatórios':'Observatories'}</h2>
          <span aria-hidden="true" className={styles.counter}>
            <span key={item.id} data-observing-number data-changed={switched ? '' : undefined}
              data-direction={backward ? 'back' : 'ahead'}>{String(map + 1).padStart(2, '0')}</span>
            {' / '}{String(entries.length).padStart(2, '0')}
          </span>
        </div>
        <div className={styles.tabs} role="group" aria-label={pt?'Escolha o mapa':'Choose a map'}>
          {entries.map((e,i) => <button type="button" key={e.id} aria-pressed={i === map}
            aria-controls="observing-plate observing-notes" onClick={() => choose(i)}>{e.name}</button>)}
        </div>
      </div>
      <div className={styles.frame} id="observing-plate">
        <div key={item.id} className={styles.mount} data-observing-frame data-changed={switched ? '' : undefined}
          data-direction={backward ? 'back' : 'ahead'}>
          <FieldPreview field="map" locale={locale}>
            <img src={item.src} draggable={false} loading="lazy" alt={item.name} width="1200" height="600" decoding="async"/>
          </FieldPreview>
          <span className={styles.collimator} aria-hidden="true" />
        </div>
        <small key={item.credit}>{item.credit}</small>
      </div>
      <div className={styles.notes} id="observing-notes">
        <div aria-live="polite" aria-atomic="true"><div key={item.id}><h3>{item.title}</h3><p>{item.description}</p></div></div>
        <Link prefetch={false} href={'/'+locale+'/observatorio#'+item.id}>{pt?'Explorar o mapa':'Explore the map'} <Arrow/></Link>
      </div>
    </div>
  </section>;
}
