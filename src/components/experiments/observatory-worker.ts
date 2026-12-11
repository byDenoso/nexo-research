import {mountEngine, type Engine} from './observatory-engine';
import type {EngineRequest, EngineResponse} from './observatory-protocol';

// The project uses the DOM TS lib. Keep this worker-specific interface narrow
// instead of globally mixing the DOM and WebWorker definitions of self.
const scope = self as unknown as {
  postMessage: (message: EngineResponse) => void;
  addEventListener: (type: 'message', listener: (event: MessageEvent<EngineRequest>) => void) => void;
};

let engine: Engine | undefined;
const send = (message: EngineResponse) => scope.postMessage(message);
const fail = () => { engine?.dispose(); engine = undefined; send({kind: 'failed'}); };

scope.addEventListener('message', event => {
  const command = event.data;
  if (command.kind === 'init') {
    send({kind: 'booted'});
    // Dedicated-worker animation frames are required to preserve display-paced
    // motion; older browsers take the existing main-thread renderer instead.
    if (typeof requestAnimationFrame !== 'function') { fail(); return; }
    void mountEngine(command.canvas, command.environment, {
      picked: value => send({kind:'picked', value}),
      scale: value => send({kind: 'scale', value}),
      counts: value => send({kind: 'counts', value}),
      running: value => send({kind: 'running', value}),
      size: (width, height) => send({kind: 'size', width, height}),
      failed: fail,
    }, new AbortController().signal).then(result => {
      engine = result;
      send({kind: 'ready'});
    }, fail);
    return;
  }
  if (!engine) return;
  try {
    switch (command.kind) {
      case 'configure': engine.configure(command.environment); break;
      case 'pick': engine.pick(command.x,command.y,command.nearest); break;
      case 'rotate': engine.rotate(command.dx, command.dy, command.smooth); break;
      case 'zoom': engine.zoomBy(command.factor, command.smooth); break;
      case 'reset': engine.reset(); break;
      case 'interrupt': engine.interruptCamera(); break;
      case 'select': engine.select(command.selection); break;
      case 'play': engine.play(command.value); break;
      case 'export': engine.exportPNG(blob => send({kind: 'blob', id: command.id, blob})); break;
    }
  } catch { fail(); }
});
