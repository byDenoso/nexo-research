import {ErositaPlot} from './ErositaPlot';
import {FigureExport} from '@/components/FigureExport';
import {visualText} from '@/lib/visual-language';
import type {ReactNode} from 'react';
import {CountUp} from '@/components/Motion';
import {pick, type Locale} from '@/lib/i18n';
import {scientificText} from '@/lib/format';
import type {Result} from '@/lib/schemas';

// Two published values of the same quantity on one axis (a "before and after"). Server-rendered
// HTML, no script: both values are printed, so the positions only add the visual distance.
export function pairOf(item: Result): {labels: [string, string]; values: [number, number]} | undefined {
  const figure = item.figure;
  if (!figure || figure.series.length !== 2) return undefined;
  const [first, second] = figure.series;
  if (first!.points.length !== 1 || second!.points.length !== 1) return undefined;
  const values: [number, number] = [first!.points[0]!.y, second!.points[0]!.y];
  if (!values.every(value => Number.isFinite(value) && value >= 0)) return undefined;
  return {labels: [first!.label.en, second!.label.en], values};
}

const niceMax = (value: number): number => {
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
};

export function PairChart({item, locale, compact = false, children}: {item: Result; locale: Locale; compact?: boolean; children?: ReactNode}) {
  const pair = pairOf(item);
  const figure = item.figure;
  if (!pair || !figure) return null;
  const interactive = !compact && item.slugs?.pt==='erosita-s8-em-funcao-do-redshift';
  const max = niceMax(Math.max(...pair.values));
  if (!(max > 0)) return null;
  const number = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en-GB', {maximumFractionDigits: 3});
  const unit = figure.y.unit;
  const labels = figure.series.map(series => scientificText(pick(series.label, locale), locale));
  const [from, to] = pair.values;
  const low = Math.min(from, to), high = Math.max(from, to);
  const ticks = [0, max / 2, max];
  return (
    <figure className="viz pair motion-reveal" data-compact={compact ? '' : undefined}>
      <figcaption className="viz-head">
        <p className="viz-title">{visualText(pick(figure.y.label, locale),locale)}{unit ? ` (${unit})` : ''}</p>
      </figcaption>
      {interactive &&
        <ErositaPlot locale={locale} rows={pair.values.map((value,i)=>({value,label:labels[i]!,text:number.format(value)+' '+unit}))} />}
      <div className="pair-plot"  aria-hidden="true">
        <div className="pair-track">
          <span className="pair-link" data-dir={to < from ? 'down' : 'up'} style={{insetInlineStart: `${100 * low / max}%`, inlineSize: `${100 * (high - low) / max}%`}} />
          <span className="pair-dot" data-step="0" style={{insetInlineStart: `${100 * from / max}%`}} />
          <span className="pair-dot" data-step="1" style={{insetInlineStart: `${100 * to / max}%`, '--from': `${100 * from / max}%`} as React.CSSProperties} />
        </div>
        <div className="sens-ticks">{ticks.map(tick => <span key={tick} style={{insetInlineStart: `${100 * tick / max}%`}}>{number.format(tick)}{unit}</span>)}</div>
      </div>
      {interactive ? <table>
        <caption>{pick(figure.y.label,locale)} ({unit})</caption>
        <tbody>{pair.values.map((value,i)=><tr key={i}><th scope="row">{labels[i]}</th><td>{number.format(value)}</td></tr>)}</tbody>
      </table> : <dl className="pair-values">
        {pair.values.map((value, index) => (
          <div key={index} data-step={index}>
            <dt><span className="pair-key" data-step={index} aria-hidden="true" />{visualText(labels[index]!,locale)}</dt>
            <dd><CountUp value={value} locale={locale === 'pt' ? 'pt-BR' : 'en-GB'} digits={(String(value).split('.')[1] ?? '').length} />{unit ? ` ${unit}` : ''}</dd>
          </div>
        ))}
      </dl>}
      <details><summary>{locale==='pt'?'Definição da medida':'Measurement definition'}</summary><p>{pick(figure.y.label,locale)} · {labels.join(' / ')}</p></details>
      <FigureExport analysis={item.id} figureId={figure.id} locale={locale} title={pick(figure.y.label,locale)} unit={unit} source={item.publicSource?.source.url ?? 'NEXO · atlas-public.json'}
        note={pick(figure.caption,locale)} points={pair.values.map((value,i)=>({label:labels[i]!, value, second:i===1}))} />
      {children}
    </figure>
  );
}
