'use client';
import {useEffect, useRef, useState} from 'react';
import {useFullscreen} from './experiments/useFullscreen';
import info from '../../data/curated/cmb.json';
import type {Locale} from '@/lib/i18n';
import type {CmbFrame} from './experiments/cmb-engine';
import {openRasterWorker} from './experiments/raster-host';

export function CmbSphere({locale}: {locale: Locale}) {
  const pt = locale === 'pt';
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'live' | 'failed'>('idle');
  const {frameRef,wide,toggleFull}=useFullscreen<HTMLElement>();
  const [spinning, setSpinning] = useState(false);
  const invalidate = useRef<() => void>(() => {});
  const view = useRef({yaw: 2.6, pitch: 0.35, zoom: 0.92, drag: null as null | {id: number; x: number; y: number; yaw: number; pitch: number; active: boolean}, spin: false});
  // The canvas exists only in the browser: the served HTML carries the caption and the scale, no empty canvas.
  const [mounted, setMounted] = useState(false);
  const [attempt,setAttempt]=useState(0);
  const mainOnly=useRef(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const el = canvas.current;
    if (!mounted || !el) return;
    const abort=new AbortController();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const small = matchMedia('(max-width: 40rem)');
    let stop = false, started = false, visible = false, raf = 0, last = 0, lastPaint = 0;
    let dirty = true, draw: (() => void) | undefined;
    let sizeDirty = true;
    let dispose: (() => void) | undefined;
    const canDraw = () => !stop && visible && !document.hidden && !!draw;
    const canSpin = () => canDraw() && view.current.spin && !view.current.drag?.active;
    const running = () => { el.dataset.running = String(canSpin()); };
    function frame(now: number) {
      raf = 0;
      if (!canDraw()) return;
      if (canSpin() && last) view.current.yaw += Math.min(80, now - last) * 0.00006;
      last = now;
      // A paused sphere has no render loop. On a small screen, limit ambient rotation to 30 FPS.
      if (dirty || (canSpin() && now - lastPaint >= (small.matches ? 30 : 14))) {
        draw?.(); dirty = false; lastPaint = now;
      }
      if (canSpin()) raf = requestAnimationFrame(frame);
    }
    function reconcile() {
      running();
      if (!canDraw()) { cancelAnimationFrame(raf); raf = 0; last = 0; return; }
      if (!raf && (dirty || canSpin())) raf = requestAnimationFrame(frame);
    }
    invalidate.current = () => { dirty = true; reconcile(); };
    function fail() {
      if (stop) return;
      cancelAnimationFrame(raf); raf = 0; draw = undefined;
      dispose?.(); dispose = undefined;
      view.current.spin = false; setSpinning(false); running(); setState('failed');
    }
    function motionChanged() {
      if (motion.matches) { view.current.spin = false; setSpinning(false); }
      last = 0; reconcile();
    }
    function lost(event: Event) { event.preventDefault(); fail(); }
    const visibility = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting); reconcile();
    });
    visibility.observe(el);
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting) || started) return;
      started = true; io.disconnect(); setState('loading'); void start();
    }, {rootMargin: '200px'});
    io.observe(el);
    const resized = () => { sizeDirty = true; invalidate.current(); };
    const resize = new ResizeObserver(resized); resize.observe(el);
    motion.addEventListener('change', motionChanged);
    small.addEventListener('change', resized);
    window.addEventListener('resize', resized);
    document.addEventListener('visibilitychange', reconcile);
    el.addEventListener('webglcontextlost', lost);

    async function start() {
      let engine:{draw:(frame:CmbFrame)=>void;dispose:()=>void};
      const useWorker=!mainOnly.current && typeof Worker==='function' && typeof el!.transferControlToOffscreen==='function';
      try {
        if(useWorker){
          const worker=await openRasterWorker(el!,{kind:'cmb',small:small.matches},fail,abort.signal);
          engine={draw:frame=>worker.draw(frame),dispose:worker.dispose};
          el!.dataset.renderer='worker';
        }else {const {createCmbEngine}=await import('./experiments/cmb-engine');engine=await createCmbEngine(el!,small.matches);el!.dataset.renderer='main';}
      }catch {if(stop)return;if(useWorker){mainOnly.current=true;setAttempt(n=>n+1);}else fail();return;}
      if(stop){engine.dispose();return;}
      dispose=engine.dispose;
      let width=1,height=1,lastDpr=-1;
      view.current.spin=false;setSpinning(view.current.spin);setState('live');
      draw=()=>{const v=view.current;const dpr=Math.min(window.devicePixelRatio||1,small.matches?1.25:2);
        if(sizeDirty||lastDpr!==dpr){width=Math.max(1,Math.round(el!.clientWidth*dpr));height=Math.max(1,Math.round(el!.clientHeight*dpr));lastDpr=dpr;sizeDirty=false;}
        engine.draw({width,height,yaw:v.yaw,pitch:v.pitch,zoom:v.zoom});};
      reconcile();
    }
    return () => {
      stop = true; abort.abort(); cancelAnimationFrame(raf); io.disconnect(); visibility.disconnect(); resize.disconnect();
      motion.removeEventListener('change', motionChanged); small.removeEventListener('change', resized);
      window.removeEventListener('resize', resized);
      document.removeEventListener('visibilitychange', reconcile); el.removeEventListener('webglcontextlost', lost);
      dispose?.(); invalidate.current = () => {}; delete el.dataset.running;
    };
  }, [mounted,attempt]);

  const spin = (value: boolean) => { view.current.spin = value; setSpinning(value); invalidate.current(); };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = view.current;
    if (e.button !== 0 || v.drag) return;
    v.drag = {id: e.pointerId, x: e.clientX, y: e.clientY, yaw: v.yaw, pitch: v.pitch, active: e.pointerType !== 'touch'};
    if (v.drag.active) spin(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const v = view.current, drag = v.drag;
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      drag.active = true; drag.yaw = v.yaw; drag.pitch = v.pitch; spin(false);
    }
    const k = 3.2 / (canvas.current?.clientHeight || 400);
    v.yaw = drag.yaw - dx * k;
    v.pitch = Math.max(-1.45, Math.min(1.45, drag.pitch + dy * k));
    invalidate.current();
  };
  const up = (e: React.PointerEvent) => {
    const drag = view.current.drag;
    if (drag?.id === e.pointerId) { view.current.drag = null; if (drag.active) invalidate.current(); }
  };
  const key = (e: React.KeyboardEvent) => { const v = view.current; const s = 0.12;
    if (e.key === 'ArrowLeft') v.yaw += s; else if (e.key === 'ArrowRight') v.yaw -= s; else if (e.key === 'ArrowUp') v.pitch = Math.min(1.45, v.pitch + s); else if (e.key === 'ArrowDown') v.pitch = Math.max(-1.45, v.pitch - s); else if (e.key === '+' || e.key === '=') v.zoom = Math.min(1.6, v.zoom * 1.1); else if (e.key === '-') v.zoom = Math.max(0.6, v.zoom / 1.1); else return; spin(false); e.preventDefault(); };
  function zoom(factor:number) {
    view.current.zoom=Math.max(.6,Math.min(1.6,view.current.zoom*factor));
    spin(false);
  }
  const lim = info.limit_uK;
  return (
    <figure ref={frameRef} className="cmb-sphere" data-wide={wide} role={wide?'dialog':undefined} aria-modal={wide||undefined} aria-labelledby="cmb-title">
      <div className="cmb-sheet">
        <picture>
          <source media="print" srcSet="/imagery/responsive/planck-print.png" />
          <img width="2048" height="1024" loading="lazy" fetchPriority="low" src="/imagery/responsive/planck-preview.webp" alt={pt?'Céu completo em coordenadas galácticas':'Full sky in Galactic coordinates'}/>
        </picture>
        <p>{pt?'Projeção equirretangular · longitude galáctica de 180° a −180°':'Equirectangular projection · Galactic longitude from 180° to −180°'}</p>
      </div>
      <div className="cmb-stage">
        {mounted && <canvas key={attempt} ref={canvas} tabIndex={0} role="img"
          aria-label={pt ? `Mapa de temperatura da radiação cósmica de fundo do Planck numa esfera, em coordenadas galácticas. Arraste ou use as setas para girar.` : `Planck cosmic microwave background temperature map on a sphere, in galactic coordinates. Drag or use the arrow keys to rotate.`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={key} />}
        {state !== 'live' && <p className="cmb-status" role="status">{!mounted
          ? (pt ? 'A esfera do Planck precisa de JavaScript para girar.' : 'The Planck sphere needs JavaScript to rotate.')
          : state === 'failed' ? (pt ? 'Seu navegador não abriu o WebGL, que a esfera usa.' : 'Your browser could not open WebGL, which the sphere uses.')
          : (pt ? 'Carregando o mapa do Planck…' : 'Loading the Planck map…')}</p>}
      </div>
      <div className="experiment-tools" style={{justifyContent: 'center'}}>
        <button type="button" disabled={state!=='live'} aria-label={pt?'Reduzir':'Zoom out'} onClick={()=>zoom(1/1.2)}>−</button>
        <button type="button" disabled={state!=='live'} aria-label={pt?'Ampliar':'Zoom in'} onClick={()=>zoom(1.2)}>+</button>
        <button type="button" disabled={state !== 'live'} onClick={() => spin(!spinning)}>{pt
          ? (spinning ? 'Pausar rotação' : 'Retomar rotação')
          : (spinning ? 'Pause rotation' : 'Resume rotation')}</button>
        <button type="button" disabled={state!=='live'} onClick={()=>{Object.assign(view.current,{yaw:2.6,pitch:.35,zoom:.92});spin(false);}}>{pt?'Restaurar':'Reset'}</button>
        <button type="button" onClick={toggleFull}>{wide?(pt?'Sair da tela cheia':'Exit fullscreen'):(pt?'Tela cheia':'Fullscreen')}</button>
      </div>
      <div className="cmb-scale" aria-hidden="true"><span>−{lim} µK</span><i /><span>+{lim} µK</span></div>
      <figcaption>{pt
        ? <>Temperatura da radiação cósmica de fundo, mapa {info.map} do {info.release}, em coordenadas galácticas. Flutuações de ±{lim} µK sobre 2,7255 K; desvio padrão de {String(info.rms_uK).replace('.', ',')} µK no céu inteiro. A faixa do plano da Via Láctea guarda resíduo de emissão da Galáxia. Créditos: {info.credit}. <a className="text-link" href={info.reference.url}>{info.reference.label}</a>.</>
        : <>Cosmic microwave background temperature, {info.map} map from {info.release}, in galactic coordinates. Fluctuations of ±{lim} µK on top of 2.7255 K; standard deviation {info.rms_uK} µK over the full sky. The Milky Way plane keeps residual Galactic emission. Credit: {info.credit}. <a className="text-link" href={info.reference.url}>{info.reference.label}</a>.</>}
      </figcaption>
    </figure>
  );
}
