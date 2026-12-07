'use client';

import {useEffect, useRef} from 'react';

// Decorative canvas for the home hero: a field of points receding from the centre
// (Hubble flow). Each point carries its velocity vector, drawn as a tail whose length
// follows the speed; the pointer pushes nearby points away and close pairs link up.
// Purely visual: hidden from assistive technology, paused off-screen or in a hidden tab,
// and drawn once, without movement, when the visitor prefers reduced motion.

type Particle = {x: number; y: number; r: number; depth: number; age: number; seed: number};

const LINK = 100;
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
    let particles: Particle[] = [];
    let raf = 0;
    let visible = true;
    let last = 0;
    const pointer = {x: -9999, y: -9999, on: false};
    const velocity = new WeakMap<Particle, {x: number; y: number}>();

    function spawn(p: Particle, anywhere: boolean) {
      const angle = Math.random() * Math.PI * 2;
      const reach = anywhere ? Math.sqrt(Math.random()) * Math.hypot(width, height) * 0.55 : 40 + Math.random() * 170;
      p.x = width * 0.62 + Math.cos(angle) * reach;
      p.y = height * 0.5 + Math.sin(angle) * reach * 0.62;
      p.depth = 0.35 + Math.random() * 0.9;
      p.r = 0.6 + p.depth * 1.15;
      p.age = anywhere ? 1 : 0;
      p.seed = Math.random() * 1000;
      velocity.set(p, {x: 0, y: 0});
    }

    function resize() {
      const box = host!.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 1.75);
      width = Math.max(1, box.width);
      height = Math.max(1, box.height);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(320, Math.round((width * height) / 3600));
      particles = Array.from({length: count}, () => {
        const p = {} as Particle;
        spawn(p, true);
        return p;
      });
    }

    function frame(time: number) {
      raf = 0;
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
      last = time;
      draw(dt, true);
      if (visible && !document.hidden && !reduced.matches) raf = requestAnimationFrame(frame);
    }

    function draw(dt: number, advance: boolean) {
      ctx!.clearRect(0, 0, width, height);
      const cx = width * 0.62;
      const cy = height * 0.5;
      for (const p of particles) {
        const v = velocity.get(p)!;
        const dx = p.x - cx;
        const dy = p.y - cy;
        // Hubble-like flow: speed grows with the distance from the centre.
        const flowX = dx * 0.045 * p.depth;
        const flowY = dy * 0.045 * p.depth;
        if (advance) {
          if (pointer.on) {
            const px = p.x - pointer.x;
            const py = p.y - pointer.y;
            const d = Math.hypot(px, py);
            if (d < PUSH && d > 0.5) {
              const f = (1 - d / PUSH) * 340 * dt;
              v.x += (px / d) * f;
              v.y += (py / d) * f;
            }
          }
          v.x *= 0.94;
          v.y *= 0.94;
          p.x += (flowX + v.x) * dt;
          p.y += (flowY + v.y) * dt;
          p.age = Math.min(1, p.age + dt * 0.6);
          if (p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) spawn(p, false);
        }
        const vx = flowX + v.x;
        const vy = flowY + v.y;
        const alpha = p.age * (0.28 + p.depth * 0.5);
        const tail = 0.32;
        ctx!.strokeStyle = `rgba(150,222,240,${(alpha * 0.8).toFixed(3)})`;
        ctx!.lineWidth = p.r * 0.7;
        ctx!.beginPath();
        ctx!.moveTo(p.x - vx * tail, p.y - vy * tail);
        ctx!.lineTo(p.x, p.y);
        ctx!.stroke();
        ctx!.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      // Links between close pairs.
      ctx!.lineWidth = 0.7;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i]!;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j]!;
          const dx = a.x - b.x;
          if (dx > LINK || dx < -LINK) continue;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > LINK * LINK) continue;
          const o = (1 - Math.sqrt(d2) / LINK) * 0.27 * Math.min(a.age, b.age);
          ctx!.strokeStyle = `rgba(110,210,235,${o.toFixed(3)})`;
          ctx!.beginPath();
          ctx!.moveTo(a.x, a.y);
          ctx!.lineTo(b.x, b.y);
          ctx!.stroke();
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
      if (reduced.matches) {
        for (const p of particles) p.age = 1;
        draw(0, false);
      } else start();
    }
    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }

    resize();
    for (const p of particles) p.age = 1;
    if (reduced.matches) draw(0, false);
    else start();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduced.matches) {
        for (const p of particles) p.age = 1;
        draw(0, false);
      }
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
