'use client';

import {usePathname} from 'next/navigation';
import {useEffect, useRef} from 'react';

// Site-wide interaction layer: reading-progress bar, header state, hero parallax,
// scroll reveals, pointer glow/tilt and magnetic buttons. Every effect is skipped
// for visitors who prefer reduced motion, and the content is readable without it.
export function SiteFX() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);

  // Scroll-linked: progress bar, header shadow, hero parallax.
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = root.scrollHeight - innerHeight;
      const y = scrollY;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      if (y > 8) root.dataset.scrolled = '';
      else delete root.dataset.scrolled;
      const hero = document.querySelector<HTMLElement>('[data-hero]');
      if (hero) {
        const h = hero.offsetHeight || 1;
        hero.style.setProperty('--hs', Math.max(0, Math.min(1, y / h)).toFixed(3));
      }
    };
    const onScroll = () => {if (!frame) frame = requestAnimationFrame(update);};
    update();
    addEventListener('scroll', onScroll, {passive: true});
    addEventListener('resize', onScroll);
    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
      delete root.dataset.scrolled;
    };
  }, [pathname]);

  // Reveal on scroll.
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!items.length) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      for (const item of items) item.dataset.in = '';
      return;
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.in = '';
        observer.unobserve(entry.target);
      }
    }, {threshold: 0.12, rootMargin: '0px 0px -6% 0px'});
    for (const item of items) {
      delete item.dataset.in;
      observer.observe(item);
    }
    return () => observer.disconnect();
  }, [pathname]);

  // Pointer: glow and tilt on [data-glow]/[data-tilt], magnetic [data-magnetic], hero parallax.
  useEffect(() => {
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (!fine.matches || reduced.matches) return;
    let active: HTMLElement | null = null;
    let hero: HTMLElement | null = null;
    let frame = 0;
    let event: PointerEvent | null = null;

    function clear(element: HTMLElement | null) {
      if (!element) return;
      for (const name of ['--rx', '--ry', '--mx', '--my', '--tx', '--ty']) element.style.removeProperty(name);
    }
    function apply() {
      frame = 0;
      if (!event) return;
      const target = event.target instanceof Element ? event.target : null;
      const next = target?.closest<HTMLElement>('[data-tilt], [data-glow], [data-magnetic]') ?? null;
      if (next !== active) {
        clear(active);
        active = next;
      }
      if (active) {
        const box = active.getBoundingClientRect();
        const x = event.clientX - box.left;
        const y = event.clientY - box.top;
        const nx = x / box.width - 0.5;
        const ny = y / box.height - 0.5;
        active.style.setProperty('--mx', x.toFixed(0) + 'px');
        active.style.setProperty('--my', y.toFixed(0) + 'px');
        if (active.hasAttribute('data-tilt')) {
          active.style.setProperty('--ry', (nx * 9).toFixed(2) + 'deg');
          active.style.setProperty('--rx', (-ny * 9).toFixed(2) + 'deg');
        }
        if (active.hasAttribute('data-magnetic')) {
          active.style.setProperty('--tx', (nx * 14).toFixed(1) + 'px');
          active.style.setProperty('--ty', (ny * 10).toFixed(1) + 'px');
        }
      }
      hero = document.querySelector<HTMLElement>('[data-hero]');
      if (hero) {
        const box = hero.getBoundingClientRect();
        if (event.clientY >= box.top && event.clientY <= box.bottom) {
          hero.style.setProperty('--hx', ((event.clientX / innerWidth - 0.5) * 2).toFixed(3));
          hero.style.setProperty('--hy', (((event.clientY - box.top) / box.height - 0.5) * 2).toFixed(3));
        }
      }
    }
    const onMove = (e: PointerEvent) => {
      event = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      clear(active);
      active = null;
      hero?.style.setProperty('--hx', '0');
      hero?.style.setProperty('--hy', '0');
    };
    document.addEventListener('pointermove', onMove, {passive: true});
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
      clear(active);
    };
  }, [pathname]);

  return <div ref={bar} className="nx-progress" aria-hidden="true" />;
}
