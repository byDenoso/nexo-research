import data from '../../data/curated/des-offset.json';
import type {Locale} from '@/lib/i18n';
import {ChartInspector} from './ChartInspector';

// Lead analysis of 26/11/2026: offset of the whole DES sample against the other supernovae.
// Values come from data/curated/des-offset.json; the figure is drawn from them, never by hand.
const W = 460, ROW = 62, TOP = 30, LEFT = 118, RIGHT = 26;
const MIN = -0.08, MAX = 0.02;

export function DesOffsetFigure({locale}: {locale: Locale}) {
  const pt = locale === 'pt';
  const n = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB', {minimumFractionDigits: 3, maximumFractionDigits: 3, signDisplay: 'exceptZero'});
  const uncertainty = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB', {minimumFractionDigits: 3, maximumFractionDigits: 3});
  const signed = (value: number) => n.format(value).replace('-', '−');
  const x = (v: number) => LEFT + ((v - MIN) / (MAX - MIN)) * (W - LEFT - RIGHT);
  const H = TOP + data.offsets.length * ROW + 30;
  const ticks = [-0.08, -0.06, -0.04, -0.02, 0, 0.02];
  return (
    <figure className="nx-paper-figure des-offset-figure" aria-labelledby="des-offset-title">
      <figcaption>
        <p className="nx-eyebrow">{pt ? 'Figura · três compilações' : 'Figure · three compilations'}</p>
        <h2 id="des-offset-title">{pt ? 'Deslocamento do DES, em magnitude' : 'DES offset, in magnitudes'}</h2>
        <p>{pt
          ? 'Cada ponto é o deslocamento médio das supernovas do DES em relação às demais, com incerteza de um desvio-padrão. Valor negativo: DES mais brilhante.'
          : 'Each point is the mean shift of the DES supernovae relative to the others, with an uncertainty of one standard deviation. Negative: DES brighter.'}</p>
      </figcaption>
      <ChartInspector locale={locale} label={pt ? 'Deslocamento do DES nas três compilações' : 'DES offset in the three compilations'}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={pt ? 'Deslocamento do DES nas três compilações' : 'DES offset in the three compilations'} style={{width: '100%', height: 'auto'}}>
        {ticks.map(t => <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={TOP - 10} y2={H - 26} stroke="var(--line)" strokeWidth={t === 0 ? 1.4 : 1} strokeDasharray={t === 0 ? undefined : '2 4'} />
          <text x={x(t)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)" fontFamily="var(--nx-data)">{t === 0 ? '0' : n.format(t).replace(/0+$/, '')}</text>
        </g>)}
        {data.offsets.map((row, i) => {
          const y = TOP + i * ROW + ROW / 2;
          return <g key={row.compilation} data-chart-detail={`${row.compilation} · ${signed(row.value)} ± ${uncertainty.format(row.error)} mag (1σ) · Δχ² = ${row.dchi2.toLocaleString(pt ? 'pt-BR' : 'en-GB')}`}>
            <rect x="0" y={y - 28} width={W} height="56" rx="4" className="chart-hit chart-row-highlight" />
            <text x={0} y={y - 4} fontSize="13" fill="var(--ink)" fontFamily="var(--nx-display)">{row.compilation}</text>
            <text x={0} y={y + 13} className="small" fill="var(--muted)" fontFamily="var(--nx-data)">{row.note[pt ? 'pt-BR' : 'en']}</text>
            <line x1={x(row.value - row.error)} x2={x(row.value + row.error)} y1={y} y2={y} stroke="var(--nx-star)" strokeWidth="1.5" />
            <line x1={x(row.value - row.error)} x2={x(row.value - row.error)} y1={y - 5} y2={y + 5} stroke="var(--nx-star)" strokeWidth="1.5" />
            <line x1={x(row.value + row.error)} x2={x(row.value + row.error)} y1={y - 5} y2={y + 5} stroke="var(--nx-star)" strokeWidth="1.5" />
            <circle cx={x(row.value)} cy={y} r="4.5" fill="var(--nx-star)" />
            <text x={x(row.value)} y={y - 12} textAnchor="middle" className="small" fill="var(--muted)" fontFamily="var(--nx-data)">{signed(row.value)} ± {uncertainty.format(row.error)}</text>
          </g>;
        })}
      </svg>
      </ChartInspector>
      <p className="nx-figure-note">{data.reference[pt ? 'pt-BR' : 'en']}</p>
      <details className="nx-values">
        <summary>{pt ? 'Ler os valores em tabela' : 'Read values as a table'}</summary>
        <table>
          <caption>{pt ? 'Deslocamento do DES e melhora do ajuste' : 'DES offset and fit improvement'}</caption>
          <thead><tr><th scope="col">{pt ? 'Compilação' : 'Compilation'}</th><th scope="col">{pt ? 'Deslocamento (mag)' : 'Offset (mag)'}</th><th scope="col">Δχ²</th></tr></thead>
          <tbody>{data.offsets.map(row => <tr key={row.compilation}><th scope="row">{row.compilation}</th><td>{signed(row.value)} ± {uncertainty.format(row.error)}</td><td>{row.dchi2.toLocaleString(pt ? 'pt-BR' : 'en-GB')}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

export function DesOffsetLead({locale}: {locale: Locale}) {
  const pt = locale === 'pt';
  return <>
    <p className="nx-eyebrow">{pt ? '01 · Expansão / supernovas Ia' : '01 · Expansion / Type Ia supernovae'}</p>
    <h2 id="cover-title">{pt ? 'As supernovas do DES estão 0,035 mag mais brilhantes que as demais' : 'The DES supernovae are 0.035 mag brighter than the rest'}</h2>
    <p className="nx-status">{pt ? '2,7–3,3 desvios-padrão · 3 compilações' : '2.7–3.3 standard deviations · 3 compilations'}</p>
    <p className="star-value">{pt ? '−0,035 ± 0,012' : '−0.035 ± 0.012'} <small>mag · Pantheon+</small></p>
    <p className="nx-deck">{pt
      ? 'O deslocamento é compatível entre Pantheon+, DES-SN5YR e DES-Dovekie. Dentro da sensibilidade do teste, permanece constante com massa da galáxia hospedeira, cor, forma da curva de luz, poeira, época, campo e redshift; a constante ajusta os dados melhor que um gradiente. O perfil favorece a leitura de um ponto zero fotométrico comum à amostra.'
      : 'The shift is consistent across Pantheon+, DES-SN5YR and DES-Dovekie. Within the sensitivity of the test, it remains constant with host mass, colour, light-curve shape, dust, epoch, field and redshift; a constant fits the data better than a gradient. This profile favours the interpretation of a photometric zero point shared by the sample.'}</p>
    <p>{pt
      ? 'Ao retirar as supernovas com redshift abaixo de 0,15, o ganho de ajuste do modelo com energia escura variável cai 94% no DES-SN5YR e 54% no Union3: o baixo z concentra a preferência, sobretudo no DES-SN5YR. A leitura em termos de ponto zero fotométrico é compatível com a absorção desse deslocamento pelo ajuste cosmológico quando se retira a âncora de baixo z.'
      : 'Removing the supernovae below a redshift of 0.15 reduces the fit improvement of the evolving dark-energy model by 94% in DES-SN5YR and 54% in Union3: the preference is concentrated at low redshift, especially in DES-SN5YR. The photometric zero-point interpretation is consistent with the cosmological fit absorbing the shift when the low-redshift anchor is removed.'}</p>
    <div className="nx-limit" id="scope">
      <h2>{pt ? 'Sensibilidade do teste' : 'Test sensitivity'}</h2>
      <p>{pt
        ? `O teste de dependência detecta diferenças a partir de cerca de 0,02 mag. A amplitude do deslocamento é compatível com ${data.independent.map(i => i.label).join(', ')}, que leem o mesmo efeito como erro do baixo z.`
        : `The dependence test detects differences from about 0.02 mag. The shift amplitude is consistent with ${data.independent.map(i => i.label).join(', ')}, who read the same effect as a low-redshift error.`}</p>
    </div>
  </>;
}
