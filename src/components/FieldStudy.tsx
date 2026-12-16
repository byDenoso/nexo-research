'use client';

import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import type {Locale} from '@/lib/i18n';
import styles from './FieldStudy.module.css';

// The field is a single raster. This locator describes the visible viewport,
// not the celestial coordinates of an object in the DESI catalogue.
export function FieldStudy({locale, children}: {locale: Locale; children: ReactNode}) {
  const pt = locale === 'pt';
  const modal = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const [scale, zoom] = useState(1);
  const anchor = useRef<{x: number; y: number} | null>(null);
  const [loaded, open] = useState(false);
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
    <button type="button" className={styles.open} aria-label={label} aria-describedby="desi-caption" aria-haspopup="dialog"
      onClick={() => {open(true); modal.current?.showModal();}}>
      <span className={styles.rail}>
        <span>DESI DR1 <span className={styles.credit}> / DESI Collaboration</span></span>
        <span className={styles.expand}>
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>
          </svg>
          {label}
        </span>
      </span>
      <span className={styles.mount}>{children}</span>
    </button>
    <dialog className={styles.dialog} ref={modal} aria-labelledby="field-name" onClose={() => {anchor.current = null; open(false); zoom(1);}}>
      <div className={styles.top}>
        <strong id="field-name">DESI DR1</strong>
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
          <img draggable={false} src="/imagery/desi-hero.jpg" decoding="async" alt={pt?'Fatia do levantamento DESI DR1 com 31.845 galáxias':'A slice of DESI DR1 with 31,845 galaxies'}/>
        </div>}
      </div>
      <div className={styles.tools}>
        <div role="group" aria-label={pt?'Ampliação':'Magnification'}>
          {[1,2,4].map(factor => <button type="button" key={factor} aria-pressed={factor === scale} onClick={() => change(factor)}>{factor}×</button>)}
        </div>
        <p>{pt?'31.845 galáxias · Arraste a imagem ampliada para explorar.':'31,845 galaxies · Drag the enlarged image to explore.'}<br/>DESI Collaboration · DR1</p>
        <button className={styles.overview} type="button" disabled={scale === 1}
          aria-label={pt?'Centralizar campo ampliado':'Centre the enlarged field'}
          title={pt?'Toque para ir a uma região. Enter centraliza o campo.':'Tap a region to navigate. Enter centres the field.'}
          onClick={e => {
            if (!e.detail) return centre(.5, .5);
            const rect = e.currentTarget.getBoundingClientRect();
            centre((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
          }}>
          {loaded && <img src="/imagery/desi-hero.jpg" alt="" draggable={false}/>}
          <span ref={frame} aria-hidden="true" />
        </button>
      </div>
    </dialog>
  </>;
}
