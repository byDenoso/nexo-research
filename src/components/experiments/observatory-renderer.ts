import type {Engine} from './observatory-engine';
import type {EngineCallbacks, EngineCommand, EngineRequest, EngineResponse, Environment} from './observatory-protocol';

export type {Selection} from './observatory-protocol';
export type Observatory = Omit<Engine, 'configure'>;
type Callbacks = Omit<EngineCallbacks, 'size'>;

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

function mountWorker(canvas: HTMLCanvasElement, environment: Environment, callbacks: EngineCallbacks, signal: AbortSignal): Promise<Engine> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    let offscreen: OffscreenCanvas;
    try {
      signal.throwIfAborted();
      worker = new Worker(new URL('./observatory-worker.ts', import.meta.url), {type: 'module', name: 'desi-observatory'});
      try { offscreen = canvas.transferControlToOffscreen(); }
      catch (error) { worker.terminate(); throw error; }
    } catch (error) { reject(error); return; }

    let ready = false, stopped = false, nextId = 0;
    const exports = new Map<number, (blob: Blob | null) => void>();
    let bootTimeout = 0;
    const dispose = () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(bootTimeout);
      signal.removeEventListener('abort', abort);
      worker.removeEventListener('message', receive);
      worker.removeEventListener('error', onError);
      worker.removeEventListener('messageerror', onError);
      // Termination cancels pending fetch/GL work in this dedicated context.
      worker.terminate();
      if (!signal.aborted) for (const callback of exports.values()) callback(null);
      exports.clear();
    };
    function fail(error: unknown) {
      if (stopped) return;
      const wasReady = ready;
      dispose();
      if (wasReady) callbacks.failed();
      else reject(error);
    }
    function abort() { fail(signal.reason); }
    function onError(event: Event) {
      // A bootstrap failure is handled by the fresh-canvas fallback below.
      event.preventDefault();
      fail(Error('Observatory worker unavailable'));
    }
    function send(command: EngineCommand) {
      if (stopped) return;
      try { worker.postMessage(command); }
      catch (error) { fail(error); }
    }
    const engine: Engine = {
      configure: environment => send({kind: 'configure', environment}),
      pick: (x,y,nearest=false) => send({kind:'pick',x,y,nearest}),
      rotate: (dx, dy, smooth = false) => send({kind: 'rotate', dx, dy, smooth}),
      zoomBy: (factor, smooth = true) => send({kind: 'zoom', factor, smooth}),
      reset: () => send({kind: 'reset'}),
      interruptCamera: () => send({kind: 'interrupt'}),
      select: selection => send({kind: 'select', selection}),
      play: value => send({kind: 'play', value}),
      exportPNG(callback) {
        if (stopped) { callback(null); return; }
        const id = nextId++;
        exports.set(id, callback);
        send({kind: 'export', id});
      },
      dispose,
    };
    function receive(event: MessageEvent<EngineResponse>) {
      if (stopped) return;
      const message = event.data;
      switch (message.kind) {
        case 'booted': clearTimeout(bootTimeout); break;
        case 'ready':
          clearTimeout(bootTimeout);
          signal.removeEventListener('abort', abort);
          ready = true;
          resolve(engine);
          break;
        case 'scale': callbacks.scale(message.value); break;
        case 'picked': callbacks.picked(message.value); break;
        case 'counts': callbacks.counts(message.value); break;
        case 'running': callbacks.running(message.value); break;
        case 'size': callbacks.size(message.width, message.height); break;
        case 'blob': {
          const callback = exports.get(message.id);
          exports.delete(message.id);
          callback?.(message.blob);
          break;
        }
        case 'failed': fail(Error('Observatory worker rendering failed')); break;
      }
    }
    worker.addEventListener('message', receive);
    worker.addEventListener('error', onError);
    worker.addEventListener('messageerror', onError);
    signal.addEventListener('abort', abort, {once: true});
    // Only bound module bootstrap, never the catalogue's network latency.
    bootTimeout = window.setTimeout(() => fail(Error('Observatory worker bootstrap timed out')), 10_000);
    try {
      const init: EngineRequest = {kind: 'init', canvas: offscreen, environment};
      worker.postMessage(init, [offscreen]);
    } catch (error) { fail(error); }
  });
}

function sameEnvironment(a: Environment, b: Environment) {
  return a.width === b.width && a.height === b.height && a.dpr === b.dpr && a.visible === b.visible &&
    a.hidden === b.hidden && a.light === b.light && a.reduced === b.reduced;
}

/** DOM/camera controls stay on the host. All catalogue and GL work is shared
 * by a dedicated worker and a compatibility path running the same engine. */
export async function mountObservatory(host: HTMLElement, callbacks: Callbacks, signal: AbortSignal): Promise<Observatory> {
  signal.throwIfAborted();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const bounds=host.getBoundingClientRect();
  let visible=bounds.bottom>0 && bounds.top<innerHeight && bounds.right>0 && bounds.left<innerWidth;
  const readEnvironment = (): Environment => ({
    width: host.clientWidth, height: host.clientHeight, dpr: window.devicePixelRatio || 1,
    visible, hidden: document.hidden, light: document.documentElement.dataset.theme === 'light', reduced: motion.matches,
  });
  let environment = readEnvironment();
  let canvas = makeCanvas();
  let renderer: 'worker' | 'main' = 'main';
  let engine: Engine | undefined;
  let disposed = false;
  let resize: ResizeObserver | undefined, intersection: IntersectionObserver | undefined, theme: MutationObserver | undefined;
  const clearAttributes = () => {
    delete host.dataset.renderer;
    delete host.dataset.bufferWidth;
    delete host.dataset.bufferHeight;
    delete host.dataset.running;
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    resize?.disconnect(); intersection?.disconnect(); theme?.disconnect();
    document.removeEventListener('visibilitychange', sync);
    motion.removeEventListener('change', sync);
    signal.removeEventListener('abort', dispose);
    engine?.dispose();
    canvas.remove();
    clearAttributes();
  };
  const failed = () => {
    // Once initialized, a lost context is a genuine renderer failure. Reveal
    // the existing poster rather than silently resetting camera/selection.
    dispose();
    if (!signal.aborted) callbacks.failed();
  };
  const engineCallbacks: EngineCallbacks = {
    ...callbacks, failed,
    size(width, height) {
      host.dataset.bufferWidth = String(width);
      host.dataset.bufferHeight = String(height);
    },
  };

  function sync() {
    if (disposed) return;
    const next = readEnvironment();
    if (sameEnvironment(environment, next)) return;
    environment = next;
    engine?.configure(next);
  }

  try {
    if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof canvas.transferControlToOffscreen === 'function') {
      // A transferred canvas can never be turned back into a main-thread
      // WebGL canvas. Try off-thread first and allocate a fresh one on failure.
      try {
        host.append(canvas);
        engine = await mountWorker(canvas, environment, engineCallbacks, signal);
        renderer = 'worker';
      } catch {
        signal.throwIfAborted();
        canvas.remove();
        canvas = makeCanvas();
        clearAttributes();
        environment = readEnvironment();
      }
    }
    if (!engine) {
      const {mountEngine} = await import('./observatory-engine');
      signal.throwIfAborted();
      // Keep the fallback attached while drawing its first frame (including
      // consumers that inspect the canvas); the poster stays visible until ready.
      host.append(canvas);
      engine = await mountEngine(canvas, environment, engineCallbacks, signal);
    }
    signal.throwIfAborted();
    host.append(canvas);
    host.dataset.renderer = renderer;
    resize = new ResizeObserver(sync);
    resize.observe(host);
    intersection = new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting); sync(); }, {threshold: 0.01});
    intersection.observe(host);
    theme = new MutationObserver(sync);
    theme.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    signal.addEventListener('abort', dispose, {once: true});
    sync();
    return {pick: engine.pick, rotate: engine.rotate, zoomBy: engine.zoomBy, reset: engine.reset, interruptCamera: engine.interruptCamera,
      select: engine.select, play: engine.play, exportPNG: engine.exportPNG, dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}
