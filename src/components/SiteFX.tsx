'use client';

import {usePathname} from 'next/navigation';
import {useEffect, useRef} from 'react';

export function SiteFX() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);

  // Keep reads independent of the content below the header.
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = root.scrollHeight - innerHeight;
      const y = scrollY;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;

    };
    const onScroll = () => {if (!frame) frame = requestAnimationFrame(update);};
    update();
    addEventListener('scroll', onScroll, {passive: true});
    addEventListener('resize', onScroll);
    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);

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

  return <div ref={bar} className="nx-progress" aria-hidden="true" />;
}
