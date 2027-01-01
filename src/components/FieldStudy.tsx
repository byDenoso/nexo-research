'use client';

import {atlasSrcSet} from '@/lib/atlas-images';
import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties} from 'react';
import type {Locale} from '@/lib/i18n';
import Link from 'next/link';
import {Arrow} from './Arrow';
import {FieldIcon} from './FieldIcon';
import {FieldSurface, PlayField, usePlayback} from './FieldSurface';
import {studyPath, useStudy} from './StudySelection';
import styles from './FieldStudy.module.css';

const plateSizes = '(min-width: 86rem) 43rem, (min-width: 53rem) 50vw, 92vw';

// Match scripts/campaign-imagery.mjs. SVG and the image both use "contain",
// so the scale and the pointer stay registered across letterboxing.
function OrbitKey({locale}:{locale:Locale}) {
  const pt = locale==='pt';
  const pxPerAu = 11.4;
  const x = 900 + 30.07*pxPerAu;
  return <svg className={styles.orbitKey} viewBox="0 0 1800 1160" aria-hidden="true">
    <g stroke="#b2dcff" strokeWidth="3" fill="none">
      <path d={`M${x} 580h95l130-147h270`}/>
      <circle cx={x} cy="580" r="9" fill="#8ecaff"/>
      <path d={`M52 136h${10*pxPerAu}m0-13v26M52 123v26`}/>
    </g>
    <g fill="#cbe8ff" stroke="#05070b" strokeWidth="12" paintOrder="stroke" fontSize="46" fontWeight="570">
      <text x="52" y="96">10 {pt?'ua':'au'}</text>
      <text x="900" textAnchor="middle" y="685" fill="#ffe3b0">{pt?'Sol':'Sun'}</text>
      <text x="1736" textAnchor="end" y="399">{pt?'Órbita de Netuno':'Neptune’s orbit'}</text>
    </g>
  </svg>;
}

// Each plate is a complete reference field, separate from the candidate counts.
export function FieldStudy({locale}: {locale: Locale}) {
  const pt = locale === 'pt';
  const {field,choose} = useStudy();
  const plates = [
    {
      id:'tnos', name:pt?'Netuno' : 'Neptune', title:'Minor Planet Center',
      src:'/imagery/tno-belt.webp', width:1800, height:1160,
      caption:pt?'Mapa de referência com objetos já catalogados.':'Reference map of previously catalogued objects.',
      credit:pt?'Projeção do NEXO com dados do Minor Planet Center':'NEXO projection using Minor Planet Center data',
    },
    {
      id:'quadruples', name:pt?'Pares':'Pairs', title:pt?'Sistema quádruplo':'Quadruple system',
      src:'/imagery/two-binaries.svg', width:1240, height:800,
      caption:pt?'Ilustração de dois pares de estrelas em eclipse.':'Illustration of two eclipsing binaries.',
      credit:pt?'Diagrama do NEXO':'NEXO diagram',
    },
    {
      id:'dusty-giants', name:pt?'Gigantes':'Giants', title:pt?'Estrela gigante':'Giant star',
      src:'/imagery/dusty-giant.svg', width:1240, height:800,
      caption:pt?'Ilustração de um disco de poeira ao redor da estrela.':'Illustration of a dust disc around the star.',
      credit:pt?'Diagrama do NEXO':'NEXO diagram',
    },
    {
      id:'compact-red', name:'Webb', title:'JWST · NIRCam',
      src:'/images/jades-gs-z14-0-field.jpg', width:3200, height:2133,
      caption:pt?'Imagem de referência do campo de JADES-GS-z14-0.':'Reference image of the JADES-GS-z14-0 field.',
      credit:'NASA, ESA, CSA, J. Olmsted (STScI), S. Carniani (Scuola Normale Superiore), JADES',
    },
    {
      id:'desi', name:'DESI', title:'DESI DR1',
      src:'/imagery/desi-hero.jpg', width:1800, height:1000,
      caption:pt?'31.845 galáxias.':'31,845 galaxies.',
      credit:'DESI Collaboration · DR1',
    }
  ] as const;
  const index = plates.findIndex(p=>p.id===field);
  const plate = plates[index]!;
  const switcher=useRef<HTMLDivElement>(null);
  const swipe=useRef<{x:number;y:number}|null>(null);
  const nextIndex=(delta:number,from=index)=>(from+delta+plates.length)%plates.length;
  function step(i:number) {
    choose(plates[i]!.id);
    switcher.current?.querySelectorAll('button')[i]?.focus({preventScroll:true});
  }
  const modal = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const [scale, zoom] = useState(1);
  const anchor = useRef<{x: number; y: number} | null>(null);
  const [loaded, open] = useState(false);
  const [playing, play] = usePlayback();
  function enlarge(){
    play(false);
    open(true);
    modal.current?.showModal();
  }
  const drag = useRef<{x: number; y: number; left: number; top: number} | null>(null);
  const label = pt ? 'Ampliar campo' : 'Enlarge field';

  function centre(x: number, y: number) {
    const el = viewport.current;
    if (!el) return;
    el.scrollTo({left: x * el.scrollWidth - el.clientWidth / 2, top: y * el.scrollHeight - el.clientHeight / 2, behavior: 'instant'});
  }

  function change(next: number) {
    const el = viewport.current;
    if (!el || next === scale) return;
    const x = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth;
    const y = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    anchor.current = {x, y};
    zoom(next);
  }

  // React may commit the new scale after the next animation frame. Restore
  // the chosen region only once the magnified plate has its new dimensions.
  useLayoutEffect(() => {
    const point = anchor.current;
    if (point) centre(point.x, point.y);
    anchor.current = null;
  }, [scale]);

  useEffect(() => {
    const el = viewport.current;
    const indicator = frame.current;
    if (!loaded || scale === 1 || !el || !indicator) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const {scrollWidth, scrollHeight, clientWidth, clientHeight, scrollLeft, scrollTop} = el;
      if (!scrollWidth || !scrollHeight) return;
      // Each dimension can be letterboxed independently on a phone or in landscape.
      indicator.style.inset = [
        scrollTop / scrollHeight, 1 - (scrollLeft + clientWidth) / scrollWidth,
        1 - (scrollTop + clientHeight) / scrollHeight, scrollLeft / scrollWidth,
      ].map(n => Math.max(0, n * 100) + '%').join(' ');
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(sync); };
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(queue) : null;
    resize?.observe(el);
    el.addEventListener('scroll', queue, {passive: true});
    sync();
    return () => {
      cancelAnimationFrame(raf);
      resize?.disconnect();
      el.removeEventListener('scroll', queue);
    };
  }, [loaded, scale]);

  return <>
    <link rel="preload" as="image" imageSrcSet={atlasSrcSet('/imagery/tno-belt.webp')} imageSizes={plateSizes} fetchPriority="high"/>
    <div id="sky-plate" className={styles.plate} aria-live="polite" aria-atomic="true">
      <div className={styles.mount}>
        <FieldSurface field={field} playing={playing}>
          <picture key={plate.src}>
            {plate.id==='desi' && <source type="image/webp" srcSet="/imagery/responsive/desi-hero-960.webp 960w, /imagery/responsive/desi-hero-1440.webp 1440w, /imagery/responsive/desi-hero-1800.webp 1800w"
              sizes={plateSizes} />}
            <img src={plate.src} srcSet={atlasSrcSet(plate.src)} sizes={plateSizes}
              width={plate.width} height={plate.height} alt={plate.id==='tnos'?(pt?'Projeção com o Sol ao centro e a órbita de Netuno em azul. A barra marca dez unidades astronômicas.':'Projection with the Sun at the centre and Neptune’s orbit in blue. Scale bar of ten astronomical units.'):''} fetchPriority="high" className={styles.sky}
              draggable={false} onClick={enlarge} />
          </picture>
          {field==='tnos' && <OrbitKey locale={locale}/>}
        </FieldSurface>
      </div>
      <Link id="field-caption" className={styles.caption} href={studyPath(locale,field)} prefetch={false}>
        <span aria-hidden="true" className={styles.counter}>0{index+1}<i>/</i>05</span>
        <span><strong>{plate.title}</strong> · {plate.caption}</span> <Arrow/>
      </Link>
    </div>
    <div className={styles.rail}>
      <div className={styles.switcher} ref={switcher} style={{'--plate':index} as CSSProperties}
        onTouchStart={e=>{
          const t=e.touches[0];
          swipe.current=e.touches.length===1 && t ? {x:t.clientX,y:t.clientY} : null;
        }}
        onTouchCancel={()=>{swipe.current=null;}}
        onTouchEnd={e=>{
          const start=swipe.current, t=e.changedTouches[0];
          swipe.current=null;
          if (!start || !t) return;
          const dx=t.clientX-start.x;
          if (Math.abs(dx)>Math.max(45,Math.abs(t.clientY-start.y)*1.7)) {
            choose(plates[nextIndex(dx<0?1:-1)]!.id);
          }
        }}
        role="group" aria-label={pt?'Escolha o campo':'Choose a field'}>
        {plates.map((p,from)=><button key={p.id} type="button" aria-pressed={field===p.id} aria-controls="sky-plate week-display"
          onKeyDown={event=>{
            const key=event.key;
            if (!['ArrowRight','ArrowLeft','Home','End'].includes(key)) return;
            event.preventDefault();
            step(key==='Home'?0:key==='End'?plates.length-1:
              nextIndex(key==='ArrowRight'?1:-1,from));
          }}
          onClick={()=>choose(p.id)}><FieldIcon field={p.id}/>{p.name}</button>)}
      </div>
      <PlayField locale={locale} playing={playing} controls="sky-plate" toggle={()=>play(p=>!p)}/>
      <button type="button" className={styles.expand} aria-label={label} aria-describedby="field-caption" aria-haspopup="dialog"
        onClick={enlarge}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>
        </svg>
        <span>{label}</span>
      </button>
    </div>
    <noscript><a href={plate.src}>{label}</a></noscript>
    <dialog className={styles.dialog} ref={modal} aria-labelledby="field-name" style={{'--ratio':plate.width/plate.height} as CSSProperties} onClose={() => {anchor.current = null; open(false); zoom(1);}}>
      <div className={styles.top}>
        <strong id="field-name">{plate.title}</strong>
        <button type="button" onClick={() => modal.current?.close()}>{pt?'Fechar':'Close'} <span aria-hidden="true">×</span></button>
      </div>
      <div className={styles.window} ref={viewport} tabIndex={0} role="region" data-zoom={scale}
        aria-label={pt?'Campo ampliado. Use as setas para navegar.':'Enlarged field. Use the arrow keys to pan.'}
        onPointerDown={e => {
          if (e.pointerType !== 'mouse' || scale === 1 || e.button !== 0) return;
          const el = e.currentTarget;
          el.setPointerCapture(e.pointerId);
          drag.current = {x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop};
        }}
        onPointerMove={e => {
          const d = drag.current;
          if (!d) return;
          e.currentTarget.scrollLeft = d.left + d.x - e.clientX;
          e.currentTarget.scrollTop = d.top + d.y - e.clientY;
        }}
        onLostPointerCapture={() => {drag.current = null;}}>
        {loaded && <div className={styles.viewport} style={{'--magnification': scale} as CSSProperties}>
          <img draggable={false} src={plate.src} decoding="async" alt={plate.caption}/>
        </div>}
      </div>
      <div className={styles.tools}>
        <div role="group" aria-label={pt?'Ampliação':'Magnification'}>
          {[1,2,4].map(factor => <button type="button" key={factor} aria-pressed={factor === scale} onClick={() => change(factor)}>{factor}×</button>)}
        </div>
        <p>{plate.id==='compact-red'?<a href="https://esawebb.org/images/jades5/" className={styles.credit}>{plate.credit}</a>:plate.credit}</p>
        <button className={styles.overview} type="button" disabled={scale === 1}
          aria-label={pt?'Centralizar campo ampliado':'Centre the enlarged field'}
          title={pt?'Toque para ir a uma região. Enter centraliza o campo.':'Tap a region to navigate. Enter centres the field.'}
          onClick={e => {
            if (!e.detail) return centre(.5, .5);
            const rect = e.currentTarget.getBoundingClientRect();
            centre((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
          }}>
          {loaded && <img src={plate.src} alt="" draggable={false}/>}
          <span ref={frame} aria-hidden="true" />
        </button>
      </div>
    </dialog>
  </>;
}
