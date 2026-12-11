import {pickPoint,tolerance} from './observatory-pick';
import {pixelsPerMpc} from './observatory-scale';
import manifest from '../../../public/observatory/provenance.json';

import type {Selection, Environment, EngineCallbacks} from './observatory-protocol';
import type {Counts} from './observatory-protocol';
const pitchStart = manifest.initial_pitch_deg * Math.PI / 180;
const yawStart = manifest.initial_yaw_rad;
const totals: Counts = [manifest.counts.DESI, manifest.counts.eROSITA];
const endianness = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

// Night theme: light points added over a dark field. Light theme: royal-blue and amber points laid over
// a transparent canvas, so the glass panel shows through. Same data, same geometry.
const colors = [[0.66, 0.77, 0.92], [0.88, 0.74, 0.54]] as const;
const lightColors = [[0.04, 0.31, 0.74], [0.73, 0.39, 0.03]] as const;   // celeste e âmbar

const vertex = `#version 300 es
in vec4 point;
uniform vec3 center, right, up, forward;
uniform vec2 scale, range;
uniform float size;
out float depth;
void main() {
  vec3 q = point.xyz - center;
  depth = clamp(dot(q, forward) / 3300.0 + 0.5, 0.0, 1.0);
  gl_Position = vec4(dot(q, right) * scale.x, dot(q, up) * scale.y, 0.0, 1.0);
  if (point.w < range.x || point.w > range.y) gl_Position = vec4(3.0, 3.0, 0.0, 1.0);
  gl_PointSize = size * mix(0.85, 1.15, depth);
}`;

const fragment = `#version 300 es
precision mediump float;
in float depth;
uniform vec3 tint;
uniform float weight;
out vec4 color;
void main() {
  float r = length(gl_PointCoord * 2.0 - 1.0);
  float alpha = (1.0 - smoothstep(0.08, 1.0, r)) * weight * mix(0.72, 1.0, depth);
  color = vec4(tint * alpha, alpha);
}`;

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const;
  for (const [kind, source] of shaders) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
    if (compiled) gl.attachShader(program, shader);
    gl.deleteShader(shader);
    if (!compiled) {
      gl.deleteProgram(program);
      throw Error('Observatory shader failed to compile');
    }
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    throw Error('Observatory program failed to link');
  }
  return program;
}

async function readLayer(parts: string[], count: number, hash: string, signal: AbortSignal) {
  async function load(packed: boolean) {
    const bytes = new Uint8Array(count * 16);
    const chunks = await Promise.all(parts.map(async part => {
      const response = await fetch('/observatory/' + (packed ? 'packed-v1/' : '') + part, {signal, priority: 'low'});
      if (!response.ok) throw Error('Observatory data unavailable');
      if (!packed) return new Uint8Array(await response.arrayBuffer());
      const body = response.body;
      if (!body) throw Error('Empty observation payload');
      const shuffled = new Uint8Array(await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      if (shuffled.length % 16 || shuffled.length > bytes.length) throw Error('Invalid packed observation size');
      const records = shuffled.length / 16, raw = new Uint8Array(shuffled.length);
      for (let byte = 0; byte < 16; byte++) for (let i = 0; i < records; i++) raw[i * 16 + byte] = shuffled[byte * records + i]!;
      return raw;
    }));
    let offset = 0;
    for (const data of chunks) { bytes.set(data, offset); offset += data.byteLength; }
    if (offset !== bytes.byteLength) throw Error('Unexpected observatory data size');
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if (Array.from(digest, val => val.toString(16).padStart(2, '0')).join('') !== hash) throw Error('Observatory data integrity check failed');
    return bytes;
  }
  let bytes: Uint8Array;
  if (typeof DecompressionStream === 'function') {
    try { bytes = await load(true); }
    catch { signal.throwIfAborted(); bytes = await load(false); }
  } else bytes = await load(false);
  if (endianness) return new Float32Array(bytes.buffer);
  const view = new DataView(bytes.buffer);
  return Float32Array.from({length: count * 4}, (_, i) => view.getFloat32(i * 4, true));
}

// One renderer for a transferred OffscreenCanvas and the main-thread fallback.
export async function mountEngine(canvas: HTMLCanvasElement | OffscreenCanvas, initial: Environment, callbacks: EngineCallbacks, signal: AbortSignal) {
  let environment = initial;
  const gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power'}) as WebGL2RenderingContext | null;
  if (!gl) throw Error('WebGL 2 unavailable');

  const program = createProgram(gl);
  const buffers: WebGLBuffer[] = [];
  const vaos: WebGLVertexArrayObject[] = [];
  const indexBuffers: (WebGLBuffer | null)[] = [null, null];
  const releaseGeometry = () => {
    for (const vao of vaos) gl.deleteVertexArray(vao);
    for (const buffer of buffers) gl.deleteBuffer(buffer);
    for (const buffer of indexBuffers) if (buffer) gl.deleteBuffer(buffer);
  };
  try {
    const points = await Promise.all(manifest.parts.map((parts, i) => readLayer(parts, totals[i]!, manifest.payload_sha256[i]!, signal)));
    signal.throwIfAborted();
    gl.useProgram(program);
    const point = gl.getAttribLocation(program, 'point');
    for (const pointsOfLayer of points) {
      const vao = gl.createVertexArray();
      if (!vao) throw Error('Observatory vertex array unavailable');
      vaos.push(vao);
      gl.bindVertexArray(vao);
      const buffer = gl.createBuffer();
      buffers.push(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, pointsOfLayer, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(point);
      gl.vertexAttribPointer(point, 4, gl.FLOAT, false, 16, 0);
    }
    gl.bindVertexArray(null);
    if (gl.getError() !== gl.NO_ERROR) throw Error('Observatory data upload failed');

    const names = ['center', 'right', 'up', 'forward', 'scale', 'range', 'size', 'tint', 'weight'] as const;
    const uniforms = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)])) as Record<typeof names[number], WebGLUniformLocation | null>;
    gl.uniform3fv(uniforms.center, manifest.camera_center_Mpc);
    gl.enable(gl.BLEND);
    let light = !environment.light;
    const applyTheme = () => {
      if (light === environment.light) return;
      light = environment.light;
      if (light) { gl.clearColor(0, 0, 0, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      else { gl.clearColor(0, 0, 0, 0); gl.blendFunc(gl.ONE, gl.ONE); }   // fundo transparente: o vidro e as galáxias aparecem atrás
    };
    applyTheme();

    let hasPick = false;
    function clearPick() {
      if (hasPick) callbacks.picked(null);
      hasPick=false;
    }
    let lastScale = 0;
    let yaw = yawStart, pitch = pitchStart, zoom = 1;
    let target: {yaw: number; pitch: number; zoom: number} | null = null;
    let lastDemandTime = 0;
    let selection: Selection = {min: 0.1, max: 0.4, layers: [true, true]};
    let lastCounts: Counts = [-1, -1], lastCountTime = -Infinity;
    let playing = false, running = false, stopped = false;
    let frame = 0, pendingDraw = 0, lastFrameTime = -Infinity, dpr = 1;
    let settleTimer: ReturnType<typeof globalThis.setTimeout> | undefined;
    let quality = 1, frameInterval = 33;
    let slowFrames = 0, fastFrames = 0, lastTick = -Infinity;
    const [cx, cy, cz] = manifest.camera_center_Mpc as [number, number, number];
    type Filter = {low: number; high: number; indices: Uint32Array; count: number};
    const filters: (Filter | undefined)[] = [];
    const indexUnavailable = [false, false];

    // The full catalogue is already within the manifest range. Narrow selections
    // retain the original point order but avoid submitting rejected vertices to
    // the GPU every frame. The index is rebuilt only when the redshift changes.
    function filterLayer(i: number, low: number, high: number): Filter | undefined {
      if (indexUnavailable[i] || (selection.min <= manifest.redshift[0]! && selection.max >= manifest.redshift[1]!)) return;
      const cached = filters[i];
      if (cached?.low === low && cached.high === high) return cached;
      const values = points[i]!;
      const indices = cached?.indices ?? new Uint32Array(totals[i]!);
      // Keep the union of the JS interval and the float32 shader interval so
      // rounding at a boundary cannot remove a visible or counted record.
      const lower = Math.min(low, Math.fround(low)), upper = Math.max(high, Math.fround(high));
      let count = 0;
      for (let j = 3; j < values.length; j += 4) {
        const z = values[j]!;
        if (z >= lower && z <= upper) indices[count++] = (j - 3) / 4;
      }
      const filter = {low, high, indices, count};
      if (count > 0) {
        const buffer = indexBuffers[i] ?? (indexBuffers[i] = gl!.createBuffer());
        if (!buffer) { indexUnavailable[i] = true; return; }
        gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, buffer);
        gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, indices.subarray(0, count), gl!.DYNAMIC_DRAW);
        if (gl!.getError() !== gl!.NO_ERROR) { indexUnavailable[i] = true; return; }
      }
      filters[i] = filter;
      return filter;
    }

    function draw(time: number) {
      const cyaw = Math.cos(yaw), syaw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const width = canvas.width, height = canvas.height;
      const fit = 2 * pixelsPerMpc(width, height) * zoom;
      const sx = fit / width, sy = fit / height;
      const cssPixelsPerMpc = sx * environment.width / 2;
      if (cssPixelsPerMpc !== lastScale) {
        lastScale = cssPixelsPerMpc;
        callbacks.scale(cssPixelsPerMpc);
      }
      const low = selection.min - tolerance, high = selection.max + tolerance;
      applyTheme();
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.uniform3f(uniforms.right, cyaw, syaw, 0);
      gl!.uniform3f(uniforms.up, -cp * syaw, cp * cyaw, sp);
      gl!.uniform3f(uniforms.forward, sp * syaw, -sp * cyaw, cp);
      gl!.uniform2f(uniforms.scale, sx, sy);
      gl!.uniform2f(uniforms.range, low, high);

      const recount = time - lastCountTime >= 500;
      const counts: Counts = [0, 0];
      for (let i = 0; i < buffers.length; i++) {
        if (!selection.layers[i]) continue;
        gl!.bindVertexArray(vaos[i]!);
        const filter = filterLayer(i, low, high);
        gl!.uniform3fv(uniforms.tint, (light ? lightColors : colors)[i]!);
        gl!.uniform1f(uniforms.weight, i === 0 ? (light ? 0.37 : 0.48) : 0.95);
        gl!.uniform1f(uniforms.size, Math.max(1, (i === 0 ? 1.9 : 4.7) * dpr));
        if (!filter) gl!.drawArrays(gl!.POINTS, 0, totals[i]!);
        else if (filter.count > 0) gl!.drawElements(gl!.POINTS, filter.count, gl!.UNSIGNED_INT, 0);
        if (!recount) continue;

        const values = points[i]!;
        let count = 0;
        const length = filter?.count ?? totals[i]!;
        for (let k = 0; k < length; k++) {
          const j = (filter ? filter.indices[k]! : k) * 4;
          const redshift = values[j + 3]!;
          if (redshift < low || redshift > high) continue;
          const x = values[j]! - cx, y = values[j + 1]! - cy, z = values[j + 2]! - cz;
          const u = (x * cyaw + y * syaw) * sx;
          const v = ((-x * syaw + y * cyaw) * cp + z * sp) * sy;
          if (Math.abs(u) <= 1 && Math.abs(v) <= 1) count++;
        }
        counts[i] = count;
      }
      if (recount) {
        lastCountTime = time;
        if (counts[0] !== lastCounts[0] || counts[1] !== lastCounts[1]) {
          lastCounts = counts;
          callbacks.counts(counts);
        }
      }
    }

    function redraw() {
      if (stopped) return;
      lastCountTime = -Infinity;
      draw(performance.now());
    }

    function moveCamera(elapsed: number) {
      if (!target) return;
      const angle = Math.atan2(Math.sin(target.yaw - yaw), Math.cos(target.yaw - yaw));
      const finished = environment.reduced || (Math.abs(angle) < 0.0005 && Math.abs(target.pitch - pitch) < 0.0005 && Math.abs(target.zoom - zoom) < 0.002);
      if (finished) {
        yaw = target.yaw; pitch = target.pitch; zoom = target.zoom; target = null;
        lastCountTime = -Infinity;
      } else {
        const blend = 1 - Math.exp(-Math.min(elapsed, 65) / 55);
        yaw += angle * blend; pitch += (target.pitch - pitch) * blend; zoom += (target.zoom - zoom) * blend;
      }
    }

    function paintDemand(time: number) {
      pendingDraw = 0;
      if (stopped || running || !environment.visible || environment.hidden) { lastDemandTime = 0; return; }
      if (target && lastDemandTime && time - lastDemandTime < frameInterval - 1) {
        pendingDraw = requestAnimationFrame(paintDemand); return;
      }
      moveCamera(lastDemandTime ? time - lastDemandTime : 16);
      // Adaptive resolution is for motion, not for the settled scientific
      // image. Restore the full normal backing store before its final draw.
      if (!target) restoreFullQuality();
      draw(time);
      if (target) { lastDemandTime = time; pendingDraw = requestAnimationFrame(paintDemand); }
      else lastDemandTime = 0;
    }

    function requestDraw(exact = false, settle = true) {
      if (stopped) return;
      if (exact) lastCountTime = -Infinity;
      if (settle || exact) clearTimeout(settleTimer);
      if (!environment.visible || environment.hidden) return;
      // A draw with an exact recount already has the final values. Only
      // coalesced manual gestures need an additional settled recount.
      if (settle && !target && !exact && !running) settleTimer = globalThis.setTimeout(() => {
        if (!environment.hidden && environment.visible && !running) requestDraw(true);
      }, 125);
      if (pendingDraw || running) return;
      pendingDraw = requestAnimationFrame(paintDemand);
    }

    function animate(time: number) {
      if (!running) return;
      const elapsed = time - lastFrameTime;
      const tickInterval = time - lastTick;
      lastTick = time;
      if (elapsed >= frameInterval - 1) {
        if (target) moveCamera(elapsed);
        else yaw += Math.min(elapsed, 150) * 0.000075;
        lastFrameTime = time;
        const before = performance.now();
        draw(time);
        const slow = performance.now() - before > frameInterval * 0.75 || elapsed > frameInterval * 1.8;
        if (slow) { slowFrames++; fastFrames = 0; }
        else if (tickInterval < 25) { fastFrames++; slowFrames = Math.max(0, slowFrames - 1); }
        if (slowFrames >= 4) {
          quality = Math.max(0.45, quality * 0.8);
          frameInterval = Math.min(125, Math.ceil(frameInterval * 1.45));
          slowFrames = 0;
          resize();
        } else if (fastFrames >= 180 && quality < 1) {
          quality = Math.min(1, quality + 0.1);
          frameInterval = Math.max(33, frameInterval - 5);
          fastFrames = 0;
          resize();
        }
      }
      frame = requestAnimationFrame(animate);
    }

    function reconcile() {
      const next = !stopped && playing && environment.visible && !environment.hidden;
      if (running === next) return;
      running = next;
      callbacks.running(running);
      if (!running) {
        cancelAnimationFrame(frame);
        requestDraw(true);
        return;
      }
      cancelAnimationFrame(pendingDraw); pendingDraw = 0; lastDemandTime = 0;
      lastFrameTime = performance.now();
      lastTick = lastFrameTime;
      frame = requestAnimationFrame(animate);
    }

    function configureBuffer() {
      const width = Math.max(1, environment.width), height = Math.max(1, environment.height);
      dpr = Math.min(environment.dpr || 1, width < 500 ? 1.25 : 1.65, Math.sqrt(900_000 / (width * height))) * quality;
      const w = Math.max(1, Math.round(width * dpr)), h = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl!.viewport(0, 0, w, h);
      callbacks.size(w, h);
    }

    function restoreFullQuality() {
      if (quality === 1 && frameInterval === 33) return;
      quality = 1; frameInterval = 33; slowFrames = 0; fastFrames = 0;
      configureBuffer();
    }

    function resize() {
      configureBuffer();
      if (environment.visible && !environment.hidden) requestDraw(true);
    }

    function dispose() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(pendingDraw);
      clearTimeout(settleTimer);
      reconcile();
      canvas.removeEventListener('webglcontextlost', lose);
      releaseGeometry();
      gl!.deleteProgram(program);
    }

    function lose(event: Event) {
      event.preventDefault();
      dispose();
      callbacks.failed();
    }

    function visibilityChanged() {
      reconcile();
      if (!environment.visible || environment.hidden) {
        cancelAnimationFrame(pendingDraw); pendingDraw = 0; lastDemandTime = 0;
        clearTimeout(settleTimer);
      } else requestDraw(true);
    }
    canvas.addEventListener('webglcontextlost', lose);
    resize();
    redraw();
    return {
      pick(x:number,y:number,nearest=false) {
        const hit=pickPoint(points,selection,{
          center:[cx,cy,cz],width:canvas.width,height:canvas.height,
          cssWidth:environment.width,cssHeight:environment.height,yaw,pitch,zoom
        },x,y,nearest);
        hasPick=true;
        callbacks.picked(hit);
      },
      configure(next: Environment) {
        const previous = environment;
        environment = next;
        if (previous.width !== next.width || previous.height !== next.height || previous.dpr !== next.dpr) { clearPick(); resize(); }
        if (previous.visible !== next.visible || previous.hidden !== next.hidden) visibilityChanged();
        if (previous.light !== next.light) requestDraw(false, false);
        if (previous.reduced !== next.reduced && next.reduced) { moveCamera(0); requestDraw(true); }
      },
      rotate(dx: number, dy: number, smooth = false) {
        clearPick();
        const previous = smooth && target ? target : {yaw, pitch, zoom};
        const next = {yaw: previous.yaw + dx * 0.008, pitch: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, previous.pitch + dy * 0.008)), zoom: previous.zoom};
        if (smooth && !environment.reduced) target = next;
        else { target = null; yaw = next.yaw; pitch = next.pitch; zoom = next.zoom; }
        requestDraw();
      },
      zoomBy(factor: number, smooth = true) {
        clearPick();
        const previous = smooth && target ? target : {yaw, pitch, zoom};
        const next = {yaw: previous.yaw, pitch: previous.pitch, zoom: Math.max(0.78, Math.min(8, previous.zoom * factor))};
        if (smooth && !environment.reduced) target = next;
        else { target = null; yaw = next.yaw; pitch = next.pitch; zoom = next.zoom; }
        requestDraw();
      },
      reset() {
        clearPick();
        if (!environment.reduced) target = {yaw: yawStart, pitch: pitchStart, zoom: 1};
        else { target = null; yaw = yawStart; pitch = pitchStart; zoom = 1; }
        requestDraw(true);
      },
      interruptCamera() {
        if (!target) return;
        target = null;
        requestDraw(true);
      },
      select(next: Selection) {
        if (next.min === selection.min && next.max === selection.max && next.layers[0] === selection.layers[0] && next.layers[1] === selection.layers[1]) return;
        clearPick();
        selection = next;
        requestDraw(true);
      },
      play(value: boolean) {
        if(value) clearPick();
        playing = value;
        reconcile();
      },
      exportPNG(onBlob: (blob: Blob | null) => void) {
        restoreFullQuality();
        redraw();
        if ('convertToBlob' in canvas) void canvas.convertToBlob({type: 'image/png'}).then(onBlob, () => onBlob(null));
        else canvas.toBlob(onBlob, 'image/png');
      },
      dispose,
    };
  } catch (error) {
    releaseGeometry();
    gl.deleteProgram(program);
    throw error;
  }
}

export type Engine = Awaited<ReturnType<typeof mountEngine>>;
