'use client';

import Link from 'next/link';
import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {D, tr} from '@/lib/dict';
import type {Locale} from '@/lib/i18n';
import type {Line} from '@/lib/schemas';
import {href} from '@/lib/seo';
import type {FamilyRow} from './ResultsBrowser';
import styles from './CatalogueMap.module.css';

const LINES = Object.keys(D.lines.items) as Line[];
const SHORT: Record<Line, [string, string]> = {expansion: ['Energia escura', 'Dark energy'], models: ['Modelos', 'Models'], probes: ['CMB e BAO', 'CMB and BAO'], galaxies: ['Galáxias', 'Galaxies'], 'local-group': ['Grupo Local', 'Local Group'], anomalies: ['Anomalias', 'Anomalies'], reproducibility: ['Reprodução', 'Reproduction']};

// One dot per research question, in the column of its first research line. Dot area follows the
// number of public records of that question. The dots enter in sequence when the panel scrolls
// into view and light up with their question on hover or keyboard focus. No value is invented.
export function CatalogueMap({rows, locale}: {rows: FamilyRow[]; locale: Locale}) {
  const pt = locale === 'pt';
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [focus, setFocus] = useState<FamilyRow | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(true); return; }
    const observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { setShown(true); observer.disconnect(); } }, {threshold: 0.2});
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const columns = LINES.map(line => rows.filter(row => row.lines[0] === line).sort((a, b) => b.recordCount - a.recordCount));
  const max = Math.max(1, ...rows.map(row => row.recordCount));
  const radius = (count: number) => 8 + 15 * Math.sqrt(count / max);
  const perRow = 3, cell = 2 * radius(max) + 4, colWidth = perRow * cell + 16, width = colWidth * LINES.length;
  const placed = columns.map(col => col.map((row, k) => ({row, x: (k % perRow - (perRow - 1) / 2) * cell, y: 74 + Math.floor(k / perRow) * cell + cell / 2})));
  const height = Math.max(...placed.map(col => (col.at(-1)?.y ?? 0) + cell / 2)) + 12;
  let index = 0;
  return (
    <section className={styles.map} aria-labelledby="catalogue-map-title" ref={ref}>
      <div className={styles.head}>
        <h2 id="catalogue-map-title">{pt ? 'O catálogo num relance' : 'The catalogue at a glance'}</h2>
        <p>{pt ? 'Cada ponto é uma pergunta científica. O tamanho segue o número de registros públicos; o anel tracejado marca perguntas com resultado negativo.' : 'Each dot is a research question. Size follows the number of public records; a dashed ring marks questions with a negative result.'}</p>
      </div>
      <div className={styles.scroll}>
        <svg viewBox={`0 0 ${width} ${height}`} className={styles.svg} data-shown={shown ? '' : undefined} role="group" aria-label={pt ? 'Mapa das perguntas por linha de pesquisa' : 'Map of questions by research line'}>
          {placed.map((col, c) => (
            <g key={LINES[c]} transform={`translate(${c * colWidth + colWidth / 2} 0)`} data-line={LINES[c]}>
              <text className={styles.colname} y="14" textAnchor="middle">{SHORT[LINES[c]!][pt ? 0 : 1]}</text>
              <text className={styles.colcount} y="46" textAnchor="middle">{col.length}</text>
              {col.map(({row, x, y}) => {
                const i = index++;
                return (
                  <Link key={row.slug} prefetch={false} href={href(locale, '/results/families/' + row.slug)} aria-label={`${row.title} · ${row.recordCount}`}
                    onMouseEnter={() => setFocus(row)} onFocus={() => setFocus(row)} onMouseLeave={() => setFocus(null)} onBlur={() => setFocus(null)}>
                    <circle className={styles.dot} data-line={LINES[c]} data-negative={row.negative ? '' : undefined} data-on={focus?.slug === row.slug ? '' : undefined}
                      style={{'--i': i, '--dy': `${-y - 20}px`} as CSSProperties} cx={x} cy={y} r={radius(row.recordCount)} />
                  </Link>
                );
              })}
            </g>
          ))}
        </svg>
      </div>
      <p className={styles.reading} role="status">{focus ? <><strong>{focus.title}</strong> · {focus.recordCount} {pt ? (focus.recordCount === 1 ? 'registro' : 'registros') : (focus.recordCount === 1 ? 'record' : 'records')}</> : (pt ? 'Passe o mouse sobre um ponto para ver a pergunta.' : 'Hover a dot to see its question.')}</p>
    </section>
  );
}
