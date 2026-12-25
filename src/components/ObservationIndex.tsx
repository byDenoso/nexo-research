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
      title:pt?'Como as galáxias se distribuem no espaço?':'How are galaxies distributed in space?',
      description:pt?'Gire o mapa e mude o intervalo de redshift para explorar outra seleção do DESI, com 143.633 galáxias e 941 grupos e aglomerados do eROSITA.':'Rotate the map and adjust the redshift interval to explore a different DESI sample with 143,633 galaxies and 941 eROSITA groups and clusters.',
      credit:'DESI DR1 · eROSITA eRASS1'},
    {id:'cmb',name:'Planck',src:'/imagery/responsive/planck-preview.webp',
      title:pt?'O que varia no céu de micro-ondas?':'What varies across the microwave sky?',
      description:pt?'Compare as pequenas diferenças de temperatura da radiação cósmica de fundo. No observatório, gire a esfera e examine os resíduos de emissão da Via Láctea.':'Compare small variations in the temperature of the cosmic microwave background. Rotate the sphere to inspect residual emission from the Milky Way.',
      credit:'ESA / Planck · SMICA 2015'},
    {id:'campo-cmb',name:'ACT × SPT',src:'/observatory/sky/spt-fine.png',
      title:pt?'Os telescópios veem as mesmas manchas?':'Do the telescopes see the same patches?',
      description:pt?'Marque uma região do céu e compare os mapas de Planck, ACT e SPT. Explore depois os espectros de temperatura e polarização.':'Mark a patch of sky to compare the Planck, ACT and SPT maps. Then explore temperature and polarisation spectra.',
      credit:pt?'SPT-SZ · 150 GHz · detalhes finos':'SPT-SZ · 150 GHz · fine structure'},
    {id:'grupo-local',name:pt?'Grupo Local':'Local Group',src:'/observatory/sky/laniakea.svg',
      title:pt?'Onde ficam as vizinhas da Via Láctea?':'Where are the Milky Way’s neighbours?',
      description:pt?'Gire o mapa das galáxias próximas, selecione uma satélite e veja a posição da Via Láctea em Laniakea.':'Rotate the map of nearby galaxies, select a satellite and locate the Milky Way within Laniakea.',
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
