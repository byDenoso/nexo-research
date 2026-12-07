'use client';

import {useEffect, useRef} from 'react';

// Decorative canvas for the home hero: a small cosmic web. Nodes (clusters) are joined by
// filaments with empty voids between them; matter streams along the filaments into the
// nodes. The pointer pushes nearby points away and the web closes again when it leaves.
// Purely visual: hidden from assistive technology, paused off-screen or in a hidden tab,
// and drawn once, without movement, when the visitor prefers reduced motion.

type Node = {x: number; y: number; mass: number};
type Edge = {a: Node; b: Node; mx: number; my: number; nx: number; ny: number};
type Particle = {
  kind: 0 | 1 | 2; // filament, halo, void
  edge: Edge | null;
  node: Node | null;
  t: number;
  dir: 1 | -1;
  speed: number;
  off: number; // perpendicular scatter (filament) or radius (halo)
  phase: number; // angle on the halo, wobble phase in the void
  fx: number;
  fy: number;
  r: number;
  depth: number;
  age: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
};

const LINK = 58;
const PUSH = 150;

export function HeroField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !host || !ctx) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes: Node[] = [];
    let edges: Edge[] = [];
    let particles: Particle[] = [];
    let raf = 0;
    let visible = true;
    let last = 0;
    let clock = 0;
    const pointer = {x: -9999, y: -9999, on: false};

    // Gaussian-ish random number in roughly [-1, 1].
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    function build() {
      const area = width * height;
      const nodeCount = Math.max(6, Math.round(area / 36000));
      nodes = [];
      // Best-candidate sampling keeps the nodes apart; the right side is favoured so the
      // web sits behind the picture and stays quiet behind the headline.
      for (let i = 0; i < nodeCount; i++) {
        let best: Node | null = null;
        let bestScore = -1;
        for (let k = 0; k < 14; k++) {
          const x = Math.random() * width;
          const y = Math.random() * height;
          let nearest = Infinity;
          for (const n of nodes) nearest = Math.min(nearest, Math.hypot(n.x - x, n.y - y));
          const score = (nodes.length ? nearest : 1) * (0.35 + 0.65 * (x / width));
          if (score > bestScore) {
            bestScore = score;
            best = {x, y, mass: Math.exp(gauss() * 0.7)};
          }
        }
        nodes.push(best!);
      }
      // Each node reaches its two nearest neighbours; a third link appears now and then.
      const reach = Math.sqrt(area / nodeCount) * 1.9;
      const seen = new Set<string>();
      edges = [];
      nodes.forEach((a, i) => {
        const order = nodes
          .map((b, j) => ({b, j, d: Math.hypot(a.x - b.x, a.y - b.y)}))
          .filter(o => o.j !== i && o.d < reach)
          .sort((p, q) => p.d - q.d)
          .slice(0, Math.random() < 0.35 ? 3 : 2);
        for (const o of order) {
          const key = i < o.j ? `${i}-${o.j}` : `${o.j}-${i}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const b = o.b;
          const len = o.d || 1;
          const nx = -(b.y - a.y) / len;
          const ny = (b.x - a.x) / len;
          const bend = gauss() * len * 0.14;
          edges.push({a, b, mx: (a.x + b.x) / 2 + nx * bend, my: (a.y + b.y) / 2 + ny * bend, nx, ny});
        }
      });
      if (!edges.length) {
        const a = nodes[0]!;
        const b = nodes[nodes.length - 1]!;
        edges.push({a, b, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, nx: 0, ny: 1});
      }

      const count = Math.min(900, Math.round(area / 1300));
      particles = Array.from({length: count}, () => makeParticle());
    }

    function makeParticle(): Particle {
      const roll = Math.random();
      const depth = 0.35 + Math.random() * 0.9;
      const p: Particle = {
        kind: roll < 0.62 ? 0 : roll < 0.9 ? 1 : 2,
        edge: null,
        node: null,
        t: Math.random(),
        dir: 1,
        speed: 0.012 + Math.random() * 0.03,
        off: 0,
        phase: Math.random() * Math.PI * 2,
        fx: Math.random() * width,
        fy: Math.random() * height,
        r: 0.6 + depth * 1.1,
        depth,
        age: 1,
        x: 0,
        y: 0,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0
      };
      if (p.kind === 0) {
        p.edge = edges[Math.floor(Math.random() * edges.length)]!;
        p.dir = p.edge.a.mass >= p.edge.b.mass ? -1 : 1; // flow towards the heavier node
        p.off = gauss() * (2 + 5 * Math.random());
      } else if (p.kind === 1) {
        p.node = nodes[Math.floor(Math.random() * nodes.length)]!;
        p.off = Math.abs(gauss()) * (10 + 22 * p.node.mass) + 2;
        p.speed = (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.2);
      }
      place(p);
      return p;
    }

    // Base position of a particle on its structure, before any push by the pointer.
    function place(p: Particle) {
      if (p.kind === 0 && p.edge) {
        const e = p.edge;
        const u = 1 - p.t;
        const x = u * u * e.a.x + 2 * u * p.t * e.mx + p.t * p.t * e.b.x;
        const y = u * u * e.a.y + 2 * u * p.t * e.my + p.t * p.t * e.b.y;
        // Filaments are thinnest in the middle and widen towards the nodes.
        const widen = 0.55 + 0.9 * Math.abs(p.t - 0.5) * 2;
        p.x = x + e.nx * p.off * widen;
        p.y = y + e.ny * p.off * widen;
      } else if (p.kind === 1 && p.node) {
        p.x = p.node.x + Math.cos(p.phase) * p.off;
        p.y = p.node.y + Math.sin(p.phase) * p.off * 0.8;
      } else {
        p.x = p.fx + Math.cos(p.phase + clock * 0.2) * 6;
        p.y = p.fy + Math.sin(p.phase * 1.3 + clock * 0.17) * 6;
      }
    }

    function resize() {
      const box = host!.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 1.75);
      width = Math.max(1, box.width);
      height = Math.max(1, box.height);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function frame(time: number) {
      raf = 0;
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
      last = time;
      clock += dt;
      draw(dt, true);
      if (visible && !document.hidden && !reduced.matches) raf = requestAnimationFrame(frame);
    }

    function draw(dt: number, advance: boolean) {
      ctx!.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (advance) {
          if (p.kind === 0) {
            p.t += p.dir * p.speed * dt;
            if (p.t > 1 || p.t < 0) {
              // Reached a node: start again at the far end and fade in.
              p.t = p.dir > 0 ? 0 : 1;
              p.age = 0;
            }
          } else if (p.kind === 1) {
            p.phase += p.speed * dt;
          }
          place(p);
          // The pointer pushes; a spring brings the particle back to the web.
          if (pointer.on) {
            const px = p.x + p.dx - pointer.x;
            const py = p.y + p.dy - pointer.y;
            const d = Math.hypot(px, py);
            if (d < PUSH && d > 0.5) {
              const f = (1 - d / PUSH) * 340 * dt;
              p.vx += (px / d) * f;
              p.vy += (py / d) * f;
            }
          }
          p.vx += -p.dx * 2.2 * dt;
          p.vy += -p.dy * 2.2 * dt;
          p.vx *= 0.93;
          p.vy *= 0.93;
          p.dx += p.vx * dt * 6;
          p.dy += p.vy * dt * 6;
          p.age = Math.min(1, p.age + dt * 0.6);
        }
        const x = p.x + p.dx;
        const y = p.y + p.dy;
        const alpha = p.age * (0.3 + p.depth * 0.5) * (p.kind === 2 ? 0.55 : 1);
        ctx!.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(x, y, p.r, 0, Math.PI * 2);
        ctx!.fill();
        p.x = x;
        p.y = y;
      }
      // Links between close pairs trace the filaments. A grid keeps the pair search cheap.
      ctx!.lineWidth = 0.7;
      const cols = Math.ceil(width / LINK) + 2;
      const rows = Math.ceil(height / LINK) + 2;
      const cells: number[][] = Array.from({length: cols * rows}, () => []);
      for (let i = 0; i < particles.length; i++) {
        const q = particles[i]!;
        const cx = Math.min(cols - 1, Math.max(0, Math.floor(q.x / LINK) + 1));
        const cy = Math.min(rows - 1, Math.max(0, Math.floor(q.y / LINK) + 1));
        cells[cy * cols + cx]!.push(i);
      }
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const here = cells[cy * cols + cx]!;
          if (!here.length) continue;
          for (let n = 0; n < 5; n++) {
            // This cell and four of its neighbours, so each pair is seen once.
            const nx = cx + (n === 0 ? 0 : n === 1 ? 1 : n === 2 ? -1 : n === 3 ? 0 : 1);
            const ny = cy + (n === 0 ? 0 : n === 1 ? 0 : 1);
            if (nx < 0 || nx >= cols || ny >= rows) continue;
            const there = cells[ny * cols + nx]!;
            for (let ii = 0; ii < here.length; ii++) {
              const a = particles[here[ii]!]!;
              for (let jj = n === 0 ? ii + 1 : 0; jj < there.length; jj++) {
                const b = particles[there[jj]!]!;
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const d2 = dx * dx + dy * dy;
                if (d2 > LINK * LINK) continue;
                const o = (1 - Math.sqrt(d2) / LINK) * 0.36 * Math.min(a.age, b.age);
                ctx!.strokeStyle = `rgba(110,210,235,${o.toFixed(3)})`;
                ctx!.beginPath();
                ctx!.moveTo(a.x, a.y);
                ctx!.lineTo(b.x, b.y);
                ctx!.stroke();
              }
            }
          }
        }
      }
      if (pointer.on && !reduced.matches) {
        const g = ctx!.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, PUSH);
        g.addColorStop(0, 'rgba(95,208,232,.16)');
        g.addColorStop(1, 'rgba(95,208,232,0)');
        ctx!.fillStyle = g;
        ctx!.fillRect(pointer.x - PUSH, pointer.y - PUSH, PUSH * 2, PUSH * 2);
      }
    }

    function start() {
      if (raf || reduced.matches || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
    function settle() {
      for (const p of particles) {
        p.age = 1;
        p.dx = p.dy = p.vx = p.vy = 0;
        place(p);
      }
      draw(0, false);
    }
    function onMove(event: PointerEvent) {
      const box = host!.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.on = true;
    }
    function onLeave() {
      pointer.on = false;
    }
    function onMotionChange() {
      stop();
      if (reduced.matches) settle();
      else start();
    }
    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }

    resize();
    for (const p of particles) p.age = 1;
    if (reduced.matches) settle();
    else start();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduced.matches) settle();
    });
    resizeObserver.observe(host);
    const intersection = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1]!.isIntersecting;
      if (visible) start();
      else stop();
    });
    intersection.observe(host);
    host.addEventListener('pointermove', onMove, {passive: true});
    host.addEventListener('pointerleave', onLeave);
    reduced.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      resizeObserver.disconnect();
      intersection.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      reduced.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="nx-field" aria-hidden="true" />;
}
