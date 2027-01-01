'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
import type {CSSProperties, KeyboardEvent, PointerEvent} from 'react';
import type {Locale} from '@/lib/i18n';
import styles from './DesiObservatory.module.css';
import {pixelsPerMpc, radialMpc, scaleBar} from './experiments/observatory-scale';
import {downloadBlob} from './experiments/download';
import type {SkyPick, EngineCallbacks} from './experiments/observatory-protocol';
import type {Observatory, Selection} from './experiments/observatory-renderer';

const defaultSelection: Selection = {min: 0.1, max: 0.4, layers: [true, true]};
// Shortcuts use the same inclusive redshift limits as the two slider handles.
const slices = [
  {pt: 'Tudo', en: 'All', min: defaultSelection.min, max: defaultSelection.max},
  {pt: 'Perto', en: 'Near', min: .1, max: .2},
  {pt: 'Meio', en: 'Middle', min: .2, max: .3},
  {pt: 'Longe', en: 'Far', min: .3, max: .4},
] as const;
const layerNames = ['DESI DR1', 'eROSITA eRASS1'] as const;
const words = {
  pt: {
    title: 'Observatório de estruturas cósmicas',
    preview: 'Primeiro quadro do mapa observado. Galáxias DESI em azul e aglomerados eROSITA em laranja.',
    radial: 'Distância comóvel a partir de nós', retry: 'Tentar 3D novamente', scale: 'Distância comóvel projetada', coverage: 'O eRASS1 da colaboração alemã cobre apenas o hemisfério galáctico oeste. Por isso os aglomerados laranja aparecem só nessa parte do mapa.',
    ruler: 'A régua mede distâncias comóveis no plano da imagem. O zoom muda a escala. O intervalo de redshift seleciona quais objetos aparecem.',
    viewport: 'Mapa tridimensional DESI e eROSITA', activate: 'Ativar 3D',
    loading: 'Carregando catálogos…', fallback: 'Prévia estática. A visualização 3D está indisponível neste dispositivo.',
    instructions: 'Arraste ou use as setas para girar. Use a pinça, a roda com o mapa em foco ou os botões para ampliar.',
    redshift: 'Redshift', min: 'Redshift mínimo', max: 'Redshift máximo', catalogues: 'Camadas e objetos visíveis',
    slices: 'Faixas de distância',
    guide: 'Neste mapa, quanto maior o redshift, maior a distância estimada. Uma área sem pontos pode ficar fora da cobertura do levantamento.',
    boundaries: 'As faixas incluem os dois limites. Um objeto na divisa aparece nas duas faixas vizinhas.',
    galaxies: 'galáxias', clusters: 'grupos e aglomerados',
    pause: 'Pausar rotação', play: 'Retomar rotação', reset: 'Restaurar câmera',
    zoomIn: 'Ampliar', zoomOut: 'Reduzir', full: 'Tela cheia', close: 'Sair da tela cheia',
    export: 'Exportar PNG', exportFailed: 'Não foi possível exportar o PNG.',
    details: 'Seleção, fontes e créditos',
    method: 'Posições observadas em distâncias comóveis. Redshift entre 0,1 e 0,4, declinação entre −10° e +10°. Modelo ΛCDM plano, H₀ = 70 km/s/Mpc e Ωₘ = 0,3.',
    limits: 'Posições de galáxias do DESI e de aglomerados do eROSITA no mesmo volume, entre z = 0,1 e 0,4. Cada catálogo tem seleção e cobertura próprias. A contagem considera os centros dentro do enquadramento.',
    provenance: 'Dados e fontes', credits: 'Créditos completos',
  },
  en: {
    title: 'Cosmic structure observatory',
    preview: 'First frame of the observed map. DESI galaxies in blue and eROSITA clusters in orange.',
    radial: 'Comoving distance from us', retry: 'Try 3D again', scale: 'Projected comoving distance', coverage: 'The public eROSITA-DE/eRASS1 data cover the western Galactic hemisphere. That is why orange cluster markers appear only in that part of the map.',
    ruler: 'The ruler measures comoving distances in the image plane. Zoom changes the scale. The redshift interval selects which objects appear.',
    viewport: 'Three-dimensional DESI and eROSITA map', activate: 'Enable 3D',
    loading: 'Loading catalogues…', fallback: 'Static preview. The 3D view is unavailable on this device.',
    instructions: 'Drag or use the arrow keys to rotate. Zoom with a pinch, with the wheel while the map is focused, or with the buttons.',
    redshift: 'Redshift', min: 'Minimum redshift', max: 'Maximum redshift', catalogues: 'Layers and visible objects',
    slices: 'Distance ranges',
    guide: 'On this map, higher redshift means a greater estimated distance. An area without points may fall outside the survey coverage.',
    boundaries: 'Each range includes both endpoints. Objects on a shared boundary appear in both adjacent ranges.',
    galaxies: 'galaxies', clusters: 'groups and clusters',
    pause: 'Pause rotation', play: 'Resume rotation', reset: 'Reset camera',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', full: 'Fullscreen', close: 'Exit fullscreen',
    export: 'Export PNG', exportFailed: 'PNG export failed.',
    details: 'Selection, sources and credits',
    method: 'Observed positions in comoving distances. Redshift between 0.1 and 0.4, declination between −10° and +10°. Flat ΛCDM model, H₀ = 70 km/s/Mpc and Ωₘ = 0.3.',
    limits: 'Positions of DESI galaxies and eROSITA clusters in the same volume, between z = 0.1 and 0.4. Each catalogue has its own selection and coverage. Counts include centres in the camera frame.',
    provenance: 'Data and sources', credits: 'Full acknowledgments',
  },
} as const;

const icons = {
  minus: <path d="M5 12h14"/>,
  plus: <path d="M5 12h14m-7-7v14"/>,
  pause: <path d="M9 5v14m6-14v14"/>,
  play: <path d="m9 5 11 7-11 7z"/>,
  reset: <path d="M4 11a8 8 0 1 1 3 7M4 6v5h5"/>,
  expand: <path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>,
  shrink: <path d="M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5"/>,
  download: <path d="M12 4v11m-4-4 4 4 4-4M5 15v5h14v-5"/>,
};

function Tool({icon, label, onClick, disabled, pressed}: {
  icon: keyof typeof icons; label: string; onClick: () => void; disabled?: boolean; pressed?: boolean;
}) {
  return <button className="desi-tool" type="button" aria-label={label} aria-pressed={pressed} title={label} disabled={disabled} onClick={onClick}>
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{icons[icon]}</svg>
  </button>;
}

type Edge = 'min' | 'max';

function RedshiftRange({value, disabled, labels, format, change}: {
  value: Selection; disabled: boolean; labels: readonly [string, string]; format: Intl.NumberFormat;
  change: (edge: Edge, value: number) => void;
}) {
  const drag = useRef<{id: number; edge?: Edge} | null>(null);
  const read = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (event.clientX - bounds.left - 12) / (bounds.width - 24)));
    return (10 + Math.round(fraction * 30)) / 100;
  };
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    const next = read(event);
    if (!drag.current.edge) {
      if (next === value.min) return;
      drag.current.edge = next < value.min ? 'min' : 'max';
      event.currentTarget.querySelector<HTMLInputElement>(`[data-edge="${drag.current.edge}"]`)?.focus({preventScroll: true});
    }
    change(drag.current.edge, next);
  }
  return <div className={styles.range} style={{'--lower': `${(value.min - .1) / .3 * 100}%`, '--upper': `${(value.max - .1) / .3 * 100}%`} as CSSProperties}
    onPointerDown={event => {
      if (disabled || event.button !== 0 || drag.current) return;
      const next = read(event);
      const edge = value.min === value.max && next === value.min ? undefined :
        Math.abs(next - value.min) < Math.abs(next - value.max) || (value.min === value.max && next < value.min) ? 'min' : 'max';
      drag.current = {id: event.pointerId, edge};
      event.currentTarget.setPointerCapture(event.pointerId);
      if (edge) event.currentTarget.querySelector<HTMLInputElement>(`[data-edge="${edge}"]`)?.focus({preventScroll: true});
      move(event);
    }} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
    <i aria-hidden="true" />
    {(['min','max'] as const).map((edge, i) => <input key={edge} data-edge={edge}
      aria-label={labels[i]} aria-valuetext={format.format(value[edge])} aria-valuemin={edge === 'min' ? .1 : value.min}
      aria-valuemax={edge === 'min' ? value.max : .4} type="range" min=".1" max=".4" step=".01" disabled={disabled}
      value={value[edge]} onChange={event => change(edge, event.currentTarget.valueAsNumber)}/>)}
  </div>;
}

export function DesiObservatory({locale}: {locale: Locale}) {
  const t = words[locale];
  const pt = locale === 'pt';
  const number = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-US');
  const zNumber = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const figure = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const observer = useRef<Observatory>(null);
  const start = useRef<(planar?:boolean) => void>(() => {});
  const pointers = useRef(new Map<number, {x: number; y: number}>());
  const interacting = useRef(false);
  const [mode, setMode] = useState<'preview' | 'loading' | 'live' | 'plane' | 'failed2d' | 'fallback'>('preview');
  const [unavailable3D, setUnavailable3D] = useState(false);
  const [scale, setScale] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selection, setSelection] = useState(defaultSelection);
  const [counts, setCounts] = useState<[number, number]>([143633, 941]);
  const tap = useRef<{id:number; x:number; y:number}|null>(null);
  const [hit, setHit] = useState<SkyPick|null>();
  const [folded, setFolded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [localFull, setLocalFull] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);
  const radial = useMemo(() => [Math.round(radialMpc(selection.min)), Math.round(radialMpc(selection.max))], [selection.min, selection.max]);
  const plane = mode === 'plane';
  const live = mode === 'live' || plane;
  const ruler = scale > 0 ? scaleBar(scale) : null;
  const fullscreen = expanded || localFull;
  const distanceNote = <p id="desi-distance-note">{t.guide}</p>;

  useEffect(() => {
    const host = stage.current!;
    const frame = figure.current!;
    const abort = new AbortController();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let started = false;
    let autoFailed = false;
    const connection = (navigator as Navigator & {connection?: {effectiveType?: string; saveData?: boolean}}).connection;
    // The two catalogues cost 1.78 MB before rendering. Let touch and small
    // screens choose 2D or 3D before transferring either catalogue.
    const compact = window.matchMedia('(max-width: 48rem), (pointer: coarse)');
    const constrained = () => compact.matches || connection?.saveData || ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '');
    const posterScale = () => {
      if (!observer.current && host.clientWidth && host.clientHeight) setScale(pixelsPerMpc(host.clientWidth, host.clientHeight));
    };
    const posterSize = new ResizeObserver(posterScale);
    posterSize.observe(host);
    posterScale();
    let paintFrame = 0;
    let loadFrame = 0;
    let idleTimer = 0;
    let nearViewport = false;

    const fail = (planar=false) => {
      started = false;
      autoFailed = true;
      observer.current = null;
      posterScale();
      setCounts([143633, 941]);
      setSelection(defaultSelection);
      setHit(undefined);
      setMode(planar ? 'failed2d' : 'fallback');
      setPlaying(false);
    };

    const begin = async (planar=false, manual=false) => {
      if ((started && (!manual || !observer.current)) || abort.signal.aborted) return;
      // Keep a working projection and its camera when the device cannot initialise WebGL.
      const previousPlane = !planar && host.dataset.backend==='canvas2d' ? observer.current : null;
      if (!previousPlane) observer.current?.dispose();
      observer.current=null;
      setHit(undefined);
      started = true;
      setMode('loading');
      try {
        const callbacks: Omit<EngineCallbacks,'size'> = {
          counts: setCounts,
          picked: setHit,
          scale: setScale,
          running: running => { host.dataset.running = String(running); },
          failed: () => fail(planar),
        };
        const mount = planar ? (await import('./experiments/observatory-plane')).mountPlane
          : (await import('./experiments/observatory-renderer')).mountObservatory;
        abort.signal.throwIfAborted();
        const engine = await mount(host,callbacks,abort.signal);
        if (abort.signal.aborted) {
          engine.dispose();
          return;
        }
        previousPlane?.dispose();
        observer.current = engine;
        if (!planar) setUnavailable3D(false);
        setPlaying(false);
        setMode(planar?'plane':'live');
      } catch {
        if (abort.signal.aborted) return;
        if (previousPlane) {
          observer.current=previousPlane;
          setUnavailable3D(true);
          setMode('plane');
        } else fail(planar);
      }
    };

    start.current = planar => begin(planar,true);
    const schedule = () => {
      if (!nearViewport || autoFailed || constrained() || motion.matches || started || document.hidden || paintFrame || loadFrame || idleTimer || document.readyState !== 'complete') return;
      paintFrame = requestAnimationFrame(() => {
        paintFrame = 0;
        loadFrame = requestAnimationFrame(() => {
          loadFrame = 0;
          // Keep initial content responsive while the browser finishes its startup work.
          idleTimer = window.setTimeout(() => {
            idleTimer = 0;
            if (nearViewport && !autoFailed && !constrained() && !motion.matches && !document.hidden) void begin();
          }, 350);
        });
      });
    };
    const onMotion = () => {
      if (motion.matches) { observer.current?.play(false); setPlaying(false); }
      else schedule();
    };
    const visibility = new IntersectionObserver(([entry]) => {
      nearViewport = Boolean(entry?.isIntersecting);
      schedule();
    }, {rootMargin: "120px 0px"});
    visibility.observe(host);
    schedule();
    document.addEventListener('visibilitychange', schedule);
    window.addEventListener('load', schedule, {once: true});
    const onFullscreen = () => setExpanded(document.fullscreenElement === frame);
    motion.addEventListener('change', onMotion);
    document.addEventListener('fullscreenchange', onFullscreen);
    const wheel = (event: WheelEvent) => {
      if (!observer.current || document.activeElement !== host || event.ctrlKey) return;
      event.preventDefault();
      observer.current.zoomBy(Math.exp(-event.deltaY * 0.0015));
    };
    host.addEventListener('wheel', wheel, {passive: false});
    return () => {
      abort.abort();
      visibility.disconnect();
      posterSize.disconnect();
      cancelAnimationFrame(paintFrame);
      cancelAnimationFrame(loadFrame);
      clearTimeout(idleTimer);
      window.removeEventListener('load', schedule);
      document.removeEventListener('visibilitychange', schedule);
      motion.removeEventListener('change', onMotion);
      document.removeEventListener('fullscreenchange', onFullscreen);
      host.removeEventListener('wheel', wheel);
      observer.current?.dispose();
      observer.current = null;
    };
  }, []);

  useEffect(() => { observer.current?.select(selection); }, [selection, live]);
  useEffect(() => { observer.current?.play(playing && !interacting.current); }, [playing, live]);

  useEffect(() => {
    if (!localFull) return;
    const frame = figure.current!;
    const previousFocus = document.activeElement as HTMLElement | null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stage.current?.focus();
    function key(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') setLocalFull(false);
      if (event.key !== 'Tab') return;
      const focusables = Array.from(frame.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex="0"], summary, details[open] a[href]'));
      const visible=focusables.filter(el=>el.getClientRects().length);
      const edge = event.shiftKey ? visible[0] : visible.at(-1);
      if (document.activeElement === edge || !frame.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? visible.at(-1) : visible[0])?.focus();
      }
    }
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', key);
      previousFocus?.focus();
    };
  }, [localFull]);

  useEffect(() => {
    if (!expanded) return;
    stage.current?.focus();
  }, [expanded]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!observer.current || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, {x: event.clientX, y: event.clientY});
    tap.current = pointers.current.size===1 ? {id:event.pointerId,x:event.clientX,y:event.clientY} : null;
    // A single inline touch may be a page scroll. Do not move or pause the
    // camera before a gesture has acquired horizontal intent.
    if (event.pointerType === 'touch' && !expanded && !localFull && pointers.current.size === 1) return;
    event.currentTarget.focus({preventScroll: true});
    interacting.current = true;
    observer.current.play(false);
    observer.current.interruptCamera();
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    const click=event.type==='pointerup' && tap.current?.id===event.pointerId;
    tap.current=null;
    if(click) {
      interacting.current=false;
      const box=event.currentTarget.getBoundingClientRect();
      identify((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
      return;
    }
    if (pointers.current.size) return;
    if (!interacting.current) return;
    interacting.current = false;
    observer.current?.play(playing);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const old = pointers.current.get(event.pointerId);
    if (!old || !observer.current) return;
    const next = {x: event.clientX, y: event.clientY};
    if(tap.current && Math.hypot(next.x-tap.current.x,next.y-tap.current.y)>6) tap.current=null;
    if (!interacting.current) {
      const dx = next.x - old.x, dy = next.y - old.y;
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      event.currentTarget.focus({preventScroll: true});
      interacting.current = true;
      observer.current.play(false);
      observer.current.interruptCamera();
    }
    pointers.current.set(event.pointerId, next);
    const pair = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (pair) observer.current.zoomBy(Math.hypot(next.x - pair.x, next.y - pair.y) / Math.max(1, Math.hypot(old.x - pair.x, old.y - pair.y)), false);
    else observer.current.rotate(next.x - old.x, next.y - old.y);
  }

  function identify(x:number,y:number,nearest=false) {
    setPlaying(false);
    observer.current?.play(false);
    observer.current?.interruptCamera();
    observer.current?.pick(x,y,nearest);
  }

  function onMapKey(event: KeyboardEvent<HTMLDivElement>) {
    const orbit = observer.current;
    if (!orbit) return;
    switch (event.key) {
      case 'Enter': identify(.5,.5,true); break;
      case 'ArrowLeft': orbit.rotate(-10, 0, true); break;
      case 'ArrowRight': orbit.rotate(10, 0, true); break;
      case 'ArrowUp': orbit.rotate(0, -10, true); break;
      case 'ArrowDown': orbit.rotate(0, 10, true); break;
      case '+': case '=': orbit.zoomBy(1.22); break;
      case '-': orbit.zoomBy(1 / 1.22); break;
      default: return;
    }
    event.preventDefault();
  }

  async function toggleFull() {
    if (localFull) return setLocalFull(false);
    if (expanded) return void document.exitFullscreen();
    try {
      await figure.current!.requestFullscreen();
    } catch {
      setLocalFull(true);
    }
  }

  function exportPNG() {
    setExportFailed(false);
    observer.current?.exportPNG(blob => {
      if (blob?.size) downloadBlob(blob, plane?'NEXO-DESI-eROSITA-2D.png':'NEXO-DESI-eROSITA-3D.png');
      else setExportFailed(true);
    });
  }

  return <figure ref={figure} className={`desi-observatory ${styles.instrument}`} data-mode={mode} data-folded={folded} data-expanded={localFull || undefined}
    role={localFull ? 'dialog' : undefined} aria-modal={localFull || undefined} aria-labelledby="desi-title">
    <div className="desi-heading">
      <h2 id="desi-title">{t.title}</h2>
      <span translate="no">DESI × eROSITA</span>
      <button className={styles.fold} type="button" aria-expanded={!folded} onClick={()=>setFolded(!folded)}>
        {pt?'Controles':'Controls'} {folded?'+':'−'}
      </button>
    </div>
    <div className={`desi-stage ${styles.stage}`} ref={stage} tabIndex={live ? 0 : undefined} role="group" aria-label={plane ? (pt?'Mapa 2D DESI e eROSITA':'2D DESI and eROSITA map') : live ? t.viewport : t.title}
      aria-describedby={live ? 'desi-instructions' : undefined} data-backend={plane?'canvas2d':live?'webgl2':undefined}
      onKeyDown={onMapKey} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={pointerUp} onPointerCancel={pointerUp} onLostPointerCapture={pointerUp}>
      <div className={styles.poster} role="img" aria-label={t.preview} aria-hidden={live || undefined} />
      {live && hit && <i className={styles.marker} aria-hidden="true" style={{left:hit.x*100+'%',top:hit.y*100+'%'}}/>}
      {ruler && <div className={styles.scale} data-mpc={ruler.mpc} title={t.scale}>
        <span aria-hidden="true" style={{width: ruler.width}} />
        <small><span className="sr-only">{t.scale} </span>{ruler.mpc >= 1000 ? `${number.format(ruler.mpc / 1000)} Gpc` : `${number.format(ruler.mpc)} Mpc`}</small>
      </div>}
    </div>
    {live && <span id="desi-instructions" className="sr-only">{plane
      ? (pt?'Arraste ou use as setas para deslocar a projeção. Use + e − para ajustar a escala.':'Drag or use arrow keys to pan. Use + and − to zoom.')
      : t.instructions}</span>}
    <div className={`desi-console ${styles.controls}`}>
      <div className={styles.modes}>
        <div role="status">
          {mode==='loading' ? t.loading : mode==='failed2d' ? (pt?'Falha ao carregar os dados 2D.':'Unable to load the 2D data.') :
            mode==='fallback' ? t.fallback : plane && unavailable3D
              ? (pt?'3D indisponível. Mantivemos a projeção 2D e seus filtros.':'3D unavailable. Your 2D view and filters are preserved.')
              : plane ? (pt?'Projeção 2D · arraste para deslocar':'2D projection · drag to pan') :
            live ? (pt?'Vista 3D':'3D view') : (pt?'Mapa observado':'Observed map')}
        </div>
        {mode!=='loading' && <div>
          {!plane && <button type="button" onClick={()=>start.current(true)}>{pt?'Explorar em 2D':'Explore in 2D'}</button>}
          {mode!=='live' && <button type="button" className="desi-activate" onClick={()=>start.current()}>{mode==='fallback'||unavailable3D?t.retry:t.activate}</button>}
        </div>}
      </div>
      {live && <div className={styles.readout} role="status">{hit
        ? <>{pt?'Mais próximo na projeção':'Nearest on screen'} · <b>{layerNames[hit.layer]}</b> · z = {hit.redshift.toLocaleString(pt?'pt-BR':'en-US',{maximumFractionDigits:5})} · {pt?'distância comóvel':'comoving distance'} ≈ {number.format(Math.round(radialMpc(hit.redshift)))} Mpc</>
        : pt?'Toque em um ponto ou pressione Enter no mapa para medir o objeto mais próximo do centro.':'Tap a point or press Enter on the map to inspect the object nearest the centre.'}</div>}
      <div className="desi-layers" role="group" aria-label={t.catalogues}>
        {layerNames.map((name, i) => <label key={name} className="desi-layer" data-catalog={i} data-selected={selection.layers[i]}>
          <input type="checkbox" checked={selection.layers[i]} disabled={!live} onChange={event => {
            const checked = event.target.checked;
            setSelection(current => ({...current, layers: i === 0 ? [checked, current.layers[1]] : [current.layers[0], checked]}));
          }} aria-label={name} />
          <span className="desi-dot" aria-hidden="true"/>
          <span>{name}<small>{i === 0 ? t.galaxies : t.clusters}</small></span>
          <output aria-live="off" data-count={counts[i]}>{number.format(counts[i]!)}</output>
        </label>)}
      </div>
      {!folded && <div className={styles.depth}>
        <div className={styles.slices} role="group" aria-label={t.slices} aria-describedby="desi-distance-note">
          {slices.map(slice => {
            const range = `z = ${zNumber.format(slice.min)}–${zNumber.format(slice.max)}`;
            return <button key={slice.en} type="button" disabled={!live}
              aria-pressed={selection.min === slice.min && selection.max === slice.max}
              aria-label={`${slice[locale]} · ${range}`} title={range}
              onClick={() => setSelection(current => ({...current, min: slice.min, max: slice.max}))}>
              {slice[locale]}
            </button>;
          })}
        </div>
        <p className={styles.radial} aria-live="polite" aria-atomic="true">{t.radial} <b>{number.format(radial[0]!)}–{number.format(radial[1]!)} Mpc</b></p>
      </div>}
      <div className="desi-toolbar">
        <div className="desi-ranges" role="group" aria-label={t.redshift}>
          <span aria-hidden="true">{t.redshift} <b>{zNumber.format(selection.min)}–{zNumber.format(selection.max)}</b></span>
          <RedshiftRange value={selection} disabled={!live} labels={[t.min, t.max]} format={zNumber}
            change={(edge, value) => setSelection(current => ({...current, [edge]: edge === 'min' ? Math.min(value, current.max) : Math.max(value, current.min)}))} />
        </div>
        <div className="desi-tools">
          <Tool icon="minus" label={t.zoomOut} disabled={!live} onClick={() => observer.current?.zoomBy(1 / 1.22)} />
          <Tool icon="plus" label={t.zoomIn} disabled={!live} onClick={() => observer.current?.zoomBy(1.22)} />
          {!plane && <Tool icon={playing ? 'pause' : 'play'} label={playing ? t.pause : t.play} disabled={!live} onClick={() => setPlaying(v => !v)} />}
          <Tool icon="reset" label={t.reset} disabled={!live} onClick={() => observer.current?.reset()} />
          <Tool icon={fullscreen ? 'shrink' : 'expand'} label={fullscreen ? t.close : t.full} onClick={toggleFull} />
          <Tool icon="download" label={t.export} disabled={!live} onClick={exportPNG} />
        </div>
      </div>
      {exportFailed && <p role="status">{t.exportFailed}</p>}
    </div>
    <figcaption>
      {!fullscreen && !folded && distanceNote}
      <details><summary>{t.details}</summary>
        {(fullscreen || folded) && distanceNote}
        <p>{t.coverage} <a href="https://erosita.mpe.mpg.de/dr1/">eROSITA-DE DR1</a></p>
        <p>{t.ruler} <a href="https://doi.org/10.48550/arXiv.astro-ph/9905116">Hogg (1999)</a></p>
        <p>{t.method}</p>
        <p>{t.boundaries}</p>
        <p>{t.limits}</p>
        <p><a href="https://data.desi.lbl.gov/doc/releases/dr1/">DESI Collaboration · DR1</a> · <a href="https://erosita.mpe.mpg.de/dr1/AllSkySurveyData_dr1/Catalogues_dr1/BulbulE_DR1/erass1cl_primary_v3.2.html">eROSITA-DE · eRASS1</a></p>
        <p><a href="/observatory/provenance.json">{t.provenance}</a> · <a href="/observatory/credits.txt">{t.credits}</a></p>
      </details>
    </figcaption>
  </figure>;
}
