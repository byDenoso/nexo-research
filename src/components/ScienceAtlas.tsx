'use client';

import Link from 'next/link';
import {useState} from 'react';
import {type Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';

const views = [
  ['expansion', 'Expansão e modelos', 'Expansion and models'],
  ['spectrum', 'Espectro e redshift', 'Spectrum and redshift'],
] as const;
type View = typeof views[number][0];
const left = 55, top = 24, width = 500, height = 180;

function pathFor(curve: (x: number) => number, xmax: number, ymax: number) {
  return Array.from({length: 401}, (_, i) => {
    const x = curve(i / 400 * xmax);
    return (i === 0 ? 'M' : 'L') + (left + i / 400 * width).toFixed(2) + ' ' + (top + height * (1 - x / ymax)).toFixed(2);
  }).join(' ');
}

export function ScienceAtlas({locale}: {locale: Locale}) {
  const pt = locale === 'pt';
  const [view, setView] = useState<View>('expansion');
  const [model, setModel] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [z, setZ] = useState(0.3);
  const f = (n: number) => n.toLocaleString(pt ? 'pt-BR' : 'en-GB', {maximumFractionDigits: 2});
  const expansion = view === 'expansion';
  const observed = 656.28 * (1 + z);
  const yMax = expansion ? 6 : 1;
  const xticks = expansion ? [0, .5, 1, 1.5, 2] : [600, 750, 900, 1050, 1200, 1350];
  const yticks = [0, yMax / 2, yMax];
  const xLabel = expansion ? 'Redshift' : (pt ? 'Comprimento de onda (nm)' : 'Wavelength (nm)');
  const yLabel = expansion ? (pt ? 'Expansão relativa à atual' : 'Expansion relative to today') : (pt ? 'Intensidade relativa' : 'Relative intensity');
  const notes = expansion
    ? (pt ? 'Exemplo teórico de Friedmann. A linha contínua usa ΛCDM plano com Ωₘ = 0,3. A tracejada usa apenas matéria, Ωₘ = 1. Ambas partem do mesmo H₀. Radiação desprezada.' : 'Friedmann model illustration. The solid line uses flat ΛCDM with Ωₘ = 0.3. The dashed line uses matter alone, Ωₘ = 1. Both start at the same H₀. Radiation is neglected.')
    : (pt ? 'Linha Hα ilustrativa. O pico de repouso em 656,28 nm se desloca para λ = λ₀(1 + z). O perfil gaussiano tem largura observada fixa de 10 nm (σ) e altura normalizada.' : 'Illustrative Hα line. Its rest peak at 656.28 nm shifts to λ = λ₀(1 + z). The Gaussian profile has fixed observed width of 10 nm (σ) and normalised height.');
  const source = expansion ? 'https://arxiv.org/abs/astro-ph/9905116' : 'https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable2.htm';
  const sourceName = expansion ? 'Hogg (1999)' : 'NIST · H I';
  const title = views[expansion ? 0 : 1][pt ? 1 : 2];

  return <section id="observable-models" className="atlas" aria-labelledby="atlas-heading">
    <div className="atlas-intro"><h2 id="atlas-heading">{pt ? 'Modelos ilustrativos' : 'Illustrative models'}</h2>
      <label htmlFor="atlas-view">{pt ? 'Visualização' : 'View'}</label>
      <select id="atlas-view" value={view} onChange={event => setView(event.target.value as View)}>{views.map(entry => <option value={entry[0]} key={entry[0]}>{entry[pt ? 1 : 2]}</option>)}</select>
      <p>{expansion ? (pt ? 'Compare um Universo com energia escura constante a outro que contém apenas matéria.' : 'Compare a Universe with constant dark energy to one containing only matter.') : (pt ? 'Desloque o controle para ver como a expansão alonga a luz emitida.' : 'Move the slider to see how expansion stretches emitted light.')}</p>
      <details><summary>{pt ? 'Parâmetros e definições' : 'Parameters and definitions'}</summary><p>{notes}</p></details>
      <a className="text-link" href={source}>{sourceName}</a>
      <Link className="text-link" href={href(locale, '/resultado-vivo')}>{pt ? 'Comparar as sondas de expansão e matéria' : 'Compare expansion and matter probes'}</Link>
    </div>
    <figure>
      <figcaption><strong>{title}</strong></figcaption>
      <p className="axis-note">{yLabel}</p>
      <svg viewBox="0 0 580 248" role="img" aria-label={title + ', ' + yLabel + ' / ' + xLabel}>
        {yticks.map((v, i) => {const y = top + height * (1 - i / (yticks.length - 1)); return <g key={v}><line className="axis-rule" x1={left} x2={left + width} y1={y} y2={y}/><text x={left - 8} y={y + 4} textAnchor="end">{f(v)}</text></g>;})}
        {xticks.map((v, i) => <text key={v} x={left + width * i / (xticks.length - 1)} y="228" textAnchor="middle">{f(v)}</text>)}
        {expansion ? [0.3, 1].map(m => <path key={m} opacity={(hover ?? model) === null || (hover ?? model) === m ? 1 : .24} onMouseEnter={() => setHover(m)} onMouseLeave={() => setHover(null)} onClick={() => setModel(m === model ? null : m)} className="atlas-line" strokeDasharray={m === 1 ? '7 4' : undefined} d={pathFor(x => Math.sqrt(m * (1 + x) ** 3 + 1 - m), 2, yMax)}/>) :
          <path className="atlas-line" d={pathFor(x => Math.exp(-.5 * ((600 + x - observed) / 10) ** 2), 750, yMax)}/>}
      </svg>
      <p className="axis-note axis-x">{xLabel}</p>
      {!expansion && <label className="spectrum-control"><span>Redshift: {f(z)} · {f(observed)} nm</span><input type="range" min="0" max="1" step=".01" value={z} aria-label="Redshift" onChange={e => setZ(Number(e.target.value))}/></label>}
      {expansion && <div className="model-legend">{[.3, 1].map(m => <button key={m} type="button" aria-pressed={model === m} onClick={() => setModel(m === model ? null : m)} onFocus={() => setHover(m)} onBlur={() => setHover(null)} onMouseEnter={() => setHover(m)} onMouseLeave={() => setHover(null)}>{m === 1 ? (pt ? 'Só matéria' : 'Matter only') : (pt ? 'Matéria e energia escura' : 'Matter and dark energy')}</button>)}</div>}
    </figure>
  </section>;
}
