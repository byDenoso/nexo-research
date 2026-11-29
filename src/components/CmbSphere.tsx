'use client';
import {useEffect, useRef, useState} from 'react';
import info from '../../data/curated/cmb.json';
import type {Locale} from '@/lib/i18n';

// The Planck SMICA temperature map on a sphere. One full-screen triangle; each fragment casts a ray
// at the unit sphere, turns the hit point into galactic (l, b), samples the equirectangular texture
// (grey = ΔT between −limit and +limit µK) and applies a diverging scale. No library, no meshes.
const vertex = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D map; uniform mat3 rot; uniform float aspect, zoom;
const float PI = 3.141592653589793;
vec3 scale(float t){
  vec3 c0 = vec3(0.09,0.16,0.52), c1 = vec3(0.25,0.45,1.0), c2 = vec3(0.95,0.96,0.98), c3 = vec3(0.96,0.62,0.27), c4 = vec3(0.70,0.16,0.12);
  t = clamp(t,0.0,1.0)*4.0;
  if(t<1.0) return mix(c0,c1,t); if(t<2.0) return mix(c1,c2,t-1.0); if(t<3.0) return mix(c2,c3,t-2.0); return mix(c3,c4,t-3.0);
}
void main(){
  vec2 q = uv * vec2(aspect, 1.0) / zoom;
  float r2 = dot(q,q);
  if(r2 > 1.0){ o = vec4(0.0); return; }
  vec3 n = vec3(q, sqrt(1.0 - r2));
  vec3 d = rot * n;
  float l = atan(d.y, d.x), b = asin(clamp(d.z,-1.0,1.0));
  vec2 st = vec2(fract(0.5 - l/(2.0*PI)), 0.5 - b/PI);
  float g = texture(map, st).r;
  vec3 c = scale(g);
  float rim = smoothstep(1.0, 0.92, sqrt(r2));
  float light = 0.82 + 0.18*n.z;
  o = vec4(c*light, rim);
  o.rgb *= o.a;
}`;

function matrix(yaw: number, pitch: number, target: Float32Array<ArrayBuffer>) {
  // camera looks along -z; columns map screen axes to galactic xyz
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // screen x → east, screen y → north, screen z → out of the sphere toward the viewer
  target[0] = -sy; target[1] = cy; target[2] = 0;
  target[3] = -sp * cy; target[4] = -sp * sy; target[5] = cp;
  target[6] = cp * cy; target[7] = cp * sy; target[8] = sp;
  return target;
}

export function CmbSphere({locale}: {locale: Locale}) {
  const pt = locale === 'pt';
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'live' | 'failed'>('idle');
  const [spinning, setSpinning] = useState(false);
  const invalidate = useRef<() => void>(() => {});
  const view = useRef({yaw: 2.6, pitch: 0.35, zoom: 0.92, drag: null as null | {id: number; x: number; y: number; yaw: number; pitch: number; active: boolean}, spin: false});
  // The canvas exists only in the browser: the served HTML carries the caption and the scale, no empty canvas.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const el = canvas.current;
    if (!mounted || !el) return;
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
      // One full-screen triangle replaces every pixel, even outside the sphere.
      // The edge is antialiased analytically in the shader; no geometry uses
      // the depth buffer, so don't allocate MSAA or depth attachments.
      const gl = el!.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'});
      if (!gl) { fail(); return; }
      const prog = gl.createProgram()!;
      let buf: WebGLBuffer | null = null, tex: WebGLTexture | null = null;
      dispose = () => { gl.deleteTexture(tex); gl.deleteBuffer(buf); gl.deleteProgram(prog); };
      for (const [kind, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const s = gl.createShader(kind)!; gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); fail(); return; }
        gl.attachShader(prog, s); gl.deleteShader(s);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { fail(); return; }
      gl.useProgram(prog);
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const img = new Image();
      img.src = `/observatory/cmb-smica-${small.matches ? 1024 : 2048}.png`;
      try { await img.decode(); } catch { fail(); return; }
      if (stop || !dispose) return;
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const uRot = gl.getUniformLocation(prog, 'rot'), uAsp = gl.getUniformLocation(prog, 'aspect'), uZoom = gl.getUniformLocation(prog, 'zoom');
      const rotation = new Float32Array(9);
      let lastDpr = -1, lastZoom = -1;
      view.current.spin = !motion.matches;
      setSpinning(view.current.spin);
      setState('live');
      draw = () => {
        const v = view.current;
        const dpr = Math.min(window.devicePixelRatio || 1, small.matches ? 1.25 : 2);
        if (sizeDirty || dpr !== lastDpr) {
          // Geometry is read on resize, not for every animation frame.
          const w = Math.max(1, Math.round(el!.clientWidth * dpr)), h = Math.max(1, Math.round(el!.clientHeight * dpr));
          if (el!.width !== w || el!.height !== h) { el!.width = w; el!.height = h; }
          gl.viewport(0, 0, w, h);
          gl.uniform1f(uAsp, w / h);
          lastDpr = dpr; sizeDirty = false;
        }
        gl.uniformMatrix3fv(uRot, false, matrix(v.yaw, v.pitch, rotation));
        if (lastZoom !== v.zoom) { gl.uniform1f(uZoom, v.zoom); lastZoom = v.zoom; }
        // No separate clear: the triangle writes transparent RGBA outside the
        // sphere and premultiplied color inside it.
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      reconcile();
    }
    return () => {
      stop = true; cancelAnimationFrame(raf); io.disconnect(); visibility.disconnect(); resize.disconnect();
      motion.removeEventListener('change', motionChanged); small.removeEventListener('change', resized);
      window.removeEventListener('resize', resized);
      document.removeEventListener('visibilitychange', reconcile); el.removeEventListener('webglcontextlost', lost);
      dispose?.(); invalidate.current = () => {}; delete el.dataset.running;
    };
  }, [mounted]);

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
  const lim = info.limit_uK;
  return (
    <figure className="cmb-sphere">
      <div className="cmb-stage">
        {mounted && <canvas ref={canvas} tabIndex={0} role="img"
          aria-label={pt ? `Mapa de temperatura da radiação cósmica de fundo do Planck numa esfera, em coordenadas galácticas. Arraste ou use as setas para girar.` : `Planck cosmic microwave background temperature map on a sphere, in galactic coordinates. Drag or use the arrow keys to rotate.`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={key} />}
        {state !== 'live' && <p className="cmb-status" role="status">{!mounted
          ? (pt ? 'A esfera do Planck precisa de JavaScript para girar.' : 'The Planck sphere needs JavaScript to rotate.')
          : state === 'failed' ? (pt ? 'Seu navegador não abriu o WebGL, que a esfera usa.' : 'Your browser could not open WebGL, which the sphere uses.')
          : (pt ? 'Carregando o mapa do Planck…' : 'Loading the Planck map…')}</p>}
      </div>
      <div className="experiment-tools" style={{justifyContent: 'center'}}>
        <button type="button" disabled={state !== 'live'} onClick={() => spin(!spinning)}>{pt
          ? (spinning ? 'Pausar rotação' : 'Retomar rotação')
          : (spinning ? 'Pause rotation' : 'Resume rotation')}</button>
      </div>
      <div className="cmb-scale" aria-hidden="true"><span>−{lim} µK</span><i /><span>+{lim} µK</span></div>
      <figcaption>{pt
        ? <>Temperatura da radiação cósmica de fundo, mapa {info.map} do {info.release}, em coordenadas galácticas. Flutuações de ±{lim} µK sobre 2,7255 K; desvio padrão de {String(info.rms_uK).replace('.', ',')} µK no céu inteiro. A faixa do plano da Via Láctea guarda resíduo de emissão da Galáxia. Créditos: {info.credit}. <a className="text-link" href={info.reference.url}>{info.reference.label}</a>.</>
        : <>Cosmic microwave background temperature, {info.map} map from {info.release}, in galactic coordinates. Fluctuations of ±{lim} µK on top of 2.7255 K; standard deviation {info.rms_uK} µK over the full sky. The Milky Way plane keeps residual Galactic emission. Credit: {info.credit}. <a className="text-link" href={info.reference.url}>{info.reference.label}</a>.</>}
      </figcaption>
    </figure>
  );
}
