import {visualText} from '@/lib/visual-language';
import Link from 'next/link';
import type {ReactNode} from 'react';
import {PairChart, pairOf} from '@/components/PairChart';
import {SensitivityChart} from '@/components/SensitivityChart';
import {pathSlug, type Family} from '@/lib/families';
import {scientificText, sameText} from '@/lib/format';
import {readResult} from '@/lib/editorial';
import {pick, type Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';
import {compilations, sensitivityPoints, sensitivityRows} from '@/lib/sensitivity';

export function FamilyFigure({family, locale}: {family: Family; locale: Locale}) {
  const pt = locale === 'pt';
  if (family.slug === 'redshift-exclusion' || family.slug === 'redshift-concentration') {
    const points = sensitivityPoints(family.records, locale);
    if (points.length < 2) return null;
    return (
      <div className="card family-figure">
        <SensitivityChart rows={sensitivityRows(points)} series={compilations(points)} locale={locale}
          title={pt ? 'Redução da melhora do ajuste' : 'Reduction in fit improvement'}
          lead={family.slug === 'redshift-concentration'
            ? (pt ? 'No DES-SN5YR, os resumos reportam reduções máximas entre cerca de 18% e 93% ao variar as faixas e o prior de Ωm. Cada ponto representa uma execução. Os cálculos legados ainda aguardam verificação independente.' : 'For DES-SN5YR, archived summaries report maximum reductions of about 18% to 93% across binning and matter-prior choices. Each point is one run. The legacy calculations still await independent verification.')
            : (pt ? 'Uma execução por ponto. Resultados para o mesmo corte podem usar priors diferentes. Abra a execução para conferir as condições.' : 'One run per dot. Runs for the same cut can use different priors. Open a run to see its conditions.')} />
      </div>
    );
  }

  if (family.slug === 'desi-dr1-tracers' || family.slug === 'fixed-expansion-growth') {
    return <ChiSquareFigure family={family} locale={locale} />;
  }

  // A single run can contain a comparison under two conditions in its published figure.
  const item = family.records.length === 1 ? family.records[0] : undefined;
  if (item?.figure && pairOf(item)) {
    return (
      <div className="card family-figure">
        <PairChart item={item} locale={locale}>
          {item.figure.limitations.map(limit => pick(limit, locale)).filter((limit, index, entries) => !sameText(limit, readResult(item, locale).limit) && !entries.slice(0, index).some(previous => sameText(previous, limit))).map((limit, index) => <p className="viz-source" key={index}>{visualText(limit,locale)}</p>)}
          <Link href={href(locale, '/results/' + pathSlug(item, locale))} className="text-link" prefetch={false}>
            {pt ? 'Método, condições e fontes' : 'Method, conditions and sources'}
          </Link>
        </PairChart>
      </div>
    );
  }
  return null;
}

// The two families define separate reference models and use the same signed Δχ² convention
// within each family. Keep the tracer and its fixed model with each value.
function ChiSquareFigure({family, locale}: {family: Family; locale: Locale}): ReactNode {
  const pt = locale === 'pt';
  const growth = family.slug === 'fixed-expansion-growth';
  const tracer = growth
    ? (pt ? /, os dados de (.+?) favorecem / : /, do (.+?) favor /)
    : (pt ? /^No DESI DR1, (.+?) favorecem / : /^In DESI DR1, do (.+?) favor /);
  const points = family.records.flatMap(item => {
    const figure = item.figure;
    if (!figure || figure.y.label.en !== 'Reference χ² − alternative χ²' || figure.y.unit !== '') return [];
    const [series] = figure.series;
    const point = series?.points[0];
    const context = tracer.exec(pt ? item.question['pt-BR'] : item.question.en)?.[1];
    if (figure.series.length !== 1 || !series || series.points.length !== 1 || !point || !context) return [];
    if (point.low !== undefined || point.high !== undefined || !Number.isFinite(point.y)) return [];
    return [{item, value: point.y, context, model: scientificText(pick(series.label, locale), locale)}];
  });
  if (points.length < 2) return null;
  const values = points.map(point => point.value);
  const magnitude = Math.max(...values.map(Math.abs));
  const step = magnitude > 0 ? 10 ** Math.floor(Math.log10(magnitude)) / 2 : 1;
  const min = Math.min(0, Math.floor(Math.min(...values) / step) * step);
  const max = Math.max(step, Math.ceil(Math.max(...values) / step) * step);
  const position = (value: number) => 100 * (value - min) / (max - min);
  const zero = position(0);
  const ticks = [...new Set([min, 0, max])];
  const number = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB', {maximumFractionDigits: 3});
  const format = (value: number) => number.format(value).replace(/^-/, '−');

  return (
    <figure className="card family-figure" style={{'--family-zero': `${zero}%`} as React.CSSProperties}>
      <figcaption>
        <h2>{pt?'Qual descrição acompanha melhor as observações?':'Which description fits the observations better?'}</h2>
        <p>{growth
          ? (pt ? 'Comparações de crescimento com a expansão fixada em cada execução.' : 'Growth comparisons with expansion held fixed in each run.')
          : (pt ? 'Comparações de pontos CPL fixos com a constante cosmológica no DESI DR1.' : 'DESI DR1 comparisons of fixed CPL points with the cosmological constant.')}</p>
      </figcaption>
      <ul role="list" className="family-chart-rows">
        {points.map(({item, value, context, model}) => {
          const end = position(value);
          return (
            <li key={item.slug}>
              <div>
                <Link href={href(locale, '/results/' + pathSlug(item, locale))} className="family-chart-label" prefetch={false}>{context}<span className="sr-only"> · {model}</span></Link>
                <details className="family-chart-model"><summary>{pt?'Configuração física':'Physical configuration'}</summary><p>{model}</p></details>
              </div>
              <div className="family-chart-track" aria-hidden="true">
                <span data-negative={value < 0 ? '' : undefined} style={{insetInlineStart: `${Math.min(zero, end)}%`, inlineSize: `${Math.abs(end - zero)}%`}} />
              </div>
              <span className="family-chart-value">{format(value)}</span>
            </li>
          );
        })}
        <li className="family-chart-axis" aria-hidden="true">
          <div className="family-chart-ticks">
            {ticks.map(tick => <span key={tick} style={{insetInlineStart: `${position(tick)}%`}}>{format(tick)}</span>)}
          </div>
        </li>
      </ul>
      <p className="family-chart-note">{pt
        ? 'Cada barra compara dois ajustes do mesmo teste. Valores positivos favorecem o ajuste da alternativa; negativos favorecem o ajuste de referência. Cada registro detalha as condições.'
        : 'Each bar compares two fits within the same test. Positive values favour the alternative fit; negative values favour the reference fit. Each record details the conditions.'}</p>
      <details><summary>{pt?'Definição da medida':'Measurement definition'}</summary><p>Δχ² = {pt?'χ² da referência − χ² da alternativa':'reference χ² − alternative χ²'}</p></details>
    </figure>
  );
}
