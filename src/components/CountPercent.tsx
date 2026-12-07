'use client';

import {useEffect, useRef} from 'react';

// Renders the final figure on the server and counts up to it when it scrolls into view.
export function CountPercent({value, locale}: {value: number; locale: 'pt' | 'en'}) {
  const ref = useRef<HTMLElement>(null);
  const format = (v: number) => new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {style: 'percent', maximumFractionDigits: 1, minimumFractionDigits: 1}).format(v);
  const final = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {style: 'percent', maximumFractionDigits: 1}).format(value);

  useEffect(() => {
    const node = ref.current;
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    let raf = 0;
    const observer = new IntersectionObserver(entries => {
      if (!entries[0]?.isIntersecting) return;
      observer.disconnect();
      const begin = performance.now();
      const run = (now: number) => {
        const t = Math.min(1, (now - begin) / 1500);
        const eased = 1 - Math.pow(1 - t, 4);
        node.textContent = t < 1 ? format(value * eased) : final;
        if (t < 1) raf = requestAnimationFrame(run);
      };
      node.textContent = format(0);
      raf = requestAnimationFrame(run);
    }, {threshold: 0.6});
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, locale]);

  return <strong ref={ref} suppressHydrationWarning>{final}</strong>;
}
