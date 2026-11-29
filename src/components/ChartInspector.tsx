'use client';

import {useEffect, useId, useRef, useState, type ReactNode} from 'react';
import type {Locale} from '@/lib/i18n';

// Keep data and SVG server-rendered. Only the currently inspected existing mark changes;
// no mouse-move render loop, no additional canvas, and no interpolated scientific values.
export function ChartInspector({children, locale, label, className = ''}: {
  children: ReactNode; locale: Locale; label: string; className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const active = useRef<Element | null>(null);
  const pinned = useRef<Element | null>(null);
  const [reading, setReading] = useState('');
  const instructions = useId();
  const pt = locale === 'pt';
  const targets = () => Array.from(root.current?.querySelectorAll('[data-chart-detail]') ?? []);
  const findMark = (target: EventTarget | null) => target instanceof Element ? target.closest('[data-chart-detail]') : null;
  const show = (mark: Element | null) => {
    if (active.current === mark) return;
    active.current?.removeAttribute('data-chart-active');
    active.current = mark;
    mark?.setAttribute('data-chart-active', '');
    setReading(mark?.getAttribute('data-chart-detail') ?? '');
  };
  // A chart may replace its data marks after a scenario change. Don't retain a stale readout.
  useEffect(() => {
    if (active.current && !root.current?.contains(active.current)) {
      active.current = null;
      pinned.current = null;
      setReading('');
    } else if (active.current) setReading(active.current.getAttribute('data-chart-detail') ?? '');
  }, [children]);

  return <div ref={root} className={'chart-inspector ' + className} tabIndex={0} role="group" aria-label={label} aria-describedby={instructions}
    onPointerOver={event => { if (event.pointerType === 'mouse' || event.pointerType === 'pen') show(findMark(event.target) ?? pinned.current); }}
    onPointerLeave={() => show(pinned.current)}
    onClick={event => { const mark = findMark(event.target); pinned.current = pinned.current === mark ? null : mark; show(pinned.current); }}
    onFocus={event => { if (event.target === event.currentTarget && !active.current) show(targets()[0] ?? null); }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { pinned.current = null; show(null); } }}
    onKeyDown={event => {
      if (event.target !== event.currentTarget) return;
      const marks = targets();
      if (!marks.length) return;
      if (event.key === 'Escape') { pinned.current = null; show(null); return; }
      const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0;
      if (!direction && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      const index = marks.indexOf(active.current!);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? marks.length - 1 : (index < 0 ? (direction > 0 ? 0 : marks.length - 1) : (index + direction + marks.length) % marks.length);
      pinned.current = marks[next]!;
      show(pinned.current);
    }}>
    <span id={instructions} className="sr-only">{pt ? 'Use as setas para consultar os pontos, ou toque em uma marca. Escape limpa a seleção.' : 'Use the arrow keys to inspect points, or tap a mark. Escape clears the selection.'}</span>
    {children}
    <output className="chart-reading" data-reading={reading ? '' : undefined} role="status">{reading}</output>
  </div>;
}
