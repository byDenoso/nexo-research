'use client';

import {useRef,useState,type CSSProperties} from 'react';
import type {Locale} from '@/lib/i18n';
import styles from './FieldStudy.module.css';

// The public DESI cover is a photographic plate, not a catalogue of selectable
// objects. Use uniform optical zoom and native panning on the original raster.
export function FieldStudy({locale}:{locale:Locale}) {
  const pt=locale==='pt';
  const modal=useRef<HTMLDialogElement>(null);
  const viewport=useRef<HTMLDivElement>(null);
  const [scale,zoom]=useState(1);
  const [loaded,open]=useState(false);
  const drag=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  function change(next:number) {
    const el=viewport.current;
    if(!el)return;
    const x=(el.scrollLeft+el.clientWidth/2)/el.scrollWidth;
    const y=(el.scrollTop+el.clientHeight/2)/el.scrollHeight;
    zoom(next);
    requestAnimationFrame(()=>el.scrollTo({left:x*el.scrollWidth-el.clientWidth/2,top:y*el.scrollHeight-el.clientHeight/2,behavior:'instant'}));
  }
  return <>
    <button type="button" className={styles.open} aria-haspopup="dialog" onClick={()=>{open(true);modal.current?.showModal()}}>
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/><circle cx="12" cy="12" r="3"/></svg>
      {pt?'Ampliar campo':'Enlarge field'}
    </button>
    <dialog className={styles.dialog} ref={modal} aria-labelledby="field-name" onClose={()=>{open(false);zoom(1)}}>
      <div className={styles.top}>
        <strong id="field-name">DESI DR1</strong>
        <button type="button" onClick={()=>modal.current?.close()}>{pt?'Fechar':'Close'} <span aria-hidden="true">×</span></button>
      </div>
      <div className={styles.window} ref={viewport} tabIndex={0} role="region" aria-label={pt?'Campo ampliado. Use as setas para navegar.':'Enlarged field. Use the arrow keys to pan.'}
        onPointerDown={e=>{
          if(e.pointerType!=='mouse'||scale===1||e.button!==0)return;
          const el=e.currentTarget;el.setPointerCapture(e.pointerId);
          drag.current={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};
        }}
        onPointerMove={e=>{
          const d=drag.current;if(!d)return;
          e.currentTarget.scrollLeft=d.left+d.x-e.clientX;e.currentTarget.scrollTop=d.top+d.y-e.clientY;
        }}
        onLostPointerCapture={()=>{drag.current=null}}>
        {loaded && <div className={styles.viewport} style={{'--magnification':scale} as CSSProperties}>
          <img draggable={false} src="/imagery/desi-hero.jpg" decoding="async" alt={pt?'Fatia do levantamento DESI DR1 com 31.845 galáxias':'A slice of DESI DR1 with 31,845 galaxies'}/>
        </div>}
      </div>
      <div className={styles.tools}>
        <div role="group" aria-label={pt?'Ampliação':'Magnification'}>
          {[1,2,4].map(factor=><button type="button" key={factor} aria-pressed={factor===scale} onClick={()=>change(factor)}>{factor}×</button>)}
        </div>
        <p>{pt?'31.845 galáxias · Arraste a imagem ampliada para explorar.':'31,845 galaxies · Drag the enlarged image to explore.'}<br/>DESI Collaboration · DR1</p>
      </div>
    </dialog>
  </>;
}
