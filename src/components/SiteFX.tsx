'use client';

import {usePathname} from 'next/navigation';
import {useEffect, useRef} from 'react';

export function SiteFX() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);

  // Browsers with a native scroll timeline need no layout reads on scroll.
  // The fallback follows both document height and the live motion preference.
  useEffect(() => {
    const track = bar.current;
    if (!track || CSS.supports('animation-timeline', 'scroll(root block)')) return;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const fraction = max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0;
      track.style.transform = `scaleX(${fraction})`;
    };
    const queue = () => {if (!frame) frame = requestAnimationFrame(update);};
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(queue) : null;
    const stop = () => {
      size?.disconnect();
      removeEventListener('scroll', queue);
      removeEventListener('resize', queue);
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const start = () => {
      stop();
      if (!motion.matches) return;
      size?.observe(document.body);
      addEventListener('scroll', queue, {passive: true});
      addEventListener('resize', queue);
      queue();
    };
    start();
    motion.addEventListener('change', start);
    return () => {
      motion.removeEventListener('change', start);
      stop();
    };
  }, [pathname]);

  // No initial hidden state: the content is readable before hydration and
  // the observer is discarded on reduced motion, including mid-session changes.
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal], [data-atlas-chapter]'));
    if (!items.length || !('IntersectionObserver' in window)) return;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.in = '';
        observer.unobserve(entry.target);
      }
    }, {threshold: 0.12, rootMargin: '0px 0px -6% 0px'});
    const start = () => {
      observer.disconnect();
      for (const item of items) {
        delete item.dataset.in;
        if (motion.matches) observer.observe(item);
      }
    };
    start();
    motion.addEventListener('change', start);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', start);
    };
  }, [pathname]);

  return <div ref={bar} className="nx-progress" aria-hidden="true" />;
}
