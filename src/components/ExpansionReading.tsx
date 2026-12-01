'use client';

import {useEffect, useRef, useState} from 'react';
import fits from '../../public/downloads/calibration-models.json';
import type {Locale} from '@/lib/i18n';

const gainFormats = {
  pt: new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2, maximumFractionDigits:2}),
  en: new Intl.NumberFormat('en-GB',{minimumFractionDigits:2, maximumFractionDigits:2}),
};
const steps = [
  {index: 0, pt: 'Na calibração original, a energia escura variável produz a maior redução de χ².', en: 'At the original calibration, evolving dark energy produces the larger reduction in χ².'},
  {index: 2, pt: 'Com uma diferença de 20 mmag no brilho, as duas explicações passam a descrever os dados com ganhos semelhantes.', en: 'At a brightness offset of 20 mmag, the fit improvements from the two explanations are close.'},
  {index: 3, pt: 'A 30 mmag, a energia escura primordial passa à frente. A ordem das preferências depende da calibração adotada.', en: 'At 30 mmag, early dark energy takes the lead. The ordering depends on the adopted calibration.'},
] as const;

export function ExpansionReading({locale}: {locale: Locale}) {
  const pt = locale === 'pt';
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!root.current) return;
    const items = [...root.current.querySelectorAll<HTMLElement>('[data-fit-step]')];
    let observer: IntersectionObserver;
    function observe() {
      observer?.disconnect();
      // Observe a two-pixel band at reading height; native scrolling needs no JS per frame.
      const mid = Math.round(innerHeight * .55);
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(items.indexOf(entry.target as HTMLElement));
        }
      }, {rootMargin: '-' + mid + 'px 0px -' + Math.max(0,innerHeight-mid-2) + 'px 0px'});
      items.forEach(item => observer.observe(item));
    }
    observe();
    window.addEventListener('resize',observe);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize',observe);
    };
  }, []);
  const selected = fits.points[steps[active]!.index]!;
  const fmt = gainFormats[locale].format;
  return <div className="fit-reading" ref={root}>
    <figure className="fit-reading-plate" aria-hidden="true">
      <figcaption>{pt ? 'Ganho de ajuste' : 'Fit improvement'} · Δχ²</figcaption>
      <strong>{selected.mmag} mmag</strong>
      {(['cpl','ede'] as const).map(model => <div className={'fit-reading-series plot-' + model} key={model}>
        <span>{model.toUpperCase()}</span><span>{fmt(selected[model])}</span>
        <i style={{transform:'scaleX(' + selected[model]/15 + ')'}}/>
      </div>)}
      <div className="fit-reading-axis"><span>0</span><span>15</span></div>
    </figure>
    <ol className="fit-reading-steps">{steps.map((s,i) => {
      const point = fits.points[s.index]!;
      return <li key={s.index} data-fit-step={i} data-current={active===i || undefined}>
        <h3>Δ = {point.mmag} mmag</h3><p>{s[locale]}</p>
        <small>Δχ² · CPL {fmt(point.cpl)} · EDE {fmt(point.ede)}</small>
      </li>;
    })}</ol>
  </div>;
}
