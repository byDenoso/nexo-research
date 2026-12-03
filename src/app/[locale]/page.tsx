import Link from 'next/link';
import {ExpansionBookmark} from '@/components/ExpansionBookmark';
import {notFound} from 'next/navigation';
import {isLocale, type Locale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';
import type {CSSProperties} from 'react';
import {HomeChapters} from './home-chapters';
import styles from './research-home.module.css';

const simulations = {total: 10_000, comparable: 6_480, source: 'https://doi.org/10.5281/zenodo.23934478'} as const;
const share = simulations.comparable / simulations.total;
const horizon = {
  source: 'https://www.eso.org/public/images/potw2217a/',
  credit: 'ESO/P. Horálek',
} as const;

function percent(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {style: 'percent', maximumFractionDigits: 1}).format(value);
}

const copy = {
  pt: {
    title: 'Energia escura e expansão do Universo',
    introduction: 'O NEXO investiga como o Universo se expande e quanto essa resposta depende da calibração das observações.',
    horizonAlt: 'A Via Láctea sobre o Observatório de La Silla, com a cúpula do telescópio de 3,6 m à direita.',
    horizonName: 'La Silla, Chile',
    horizonTreatment: 'Recorte em azul',
    featured: 'Resultado em destaque',
    finding: 'das simulações sem degrau igualaram ou superaram o sinal observado nas supernovas',
    method: 'No Pantheon+, procuramos uma mudança abrupta no brilho padronizado em 62 cortes de redshift. Flutuações estatísticas produziram sinais tão fortes quanto o dos dados em 6.480 das 10.000 simulações.',
    sourceLabel: 'Dados e figuras no Zenodo',
    dataset: 'Pantheon+ · teste de referência',
    figure: 'Simulações sem degrau de calibração',
    comparable: 'Sinal igual ou maior que nos dados',
    smaller: 'Sinal menor que nos dados',
    all: 'Todas as simulações',
    selection: 'Destacar na figura',
    scale: 'Escala angular em porcentagem do total.',
    links: [
      ['Pesquisa', 'Energia escura e H₀', '/research/expansion'],
      ['Observatórios', 'Explore o mapa 3D de galáxias e aglomerados', '/observatorio#estruturas'],
      ['Autor', 'Dener Pereira', '/autor'],
    ],
  },
  en: {
    title: 'Dark energy and the expansion of the Universe',
    introduction: 'NEXO studies how the Universe expands and how much the answer depends on the calibration of observations.',
    horizonAlt: 'The Milky Way above La Silla Observatory, with the dome of the 3.6-metre telescope on the right.',
    horizonName: 'La Silla, Chile',
    horizonTreatment: 'Blue-toned crop',
    featured: 'Featured result',
    finding: 'of simulations without a step matched or exceeded the signal seen in the supernova data',
    method: 'In Pantheon+, we searched for an abrupt change in standardised brightness at 62 redshift cuts. Statistical fluctuations produced a signal at least as strong as the one in the data in 6,480 out of 10,000 simulations.',
    sourceLabel: 'Data and figures on Zenodo',
    dataset: 'Pantheon+ · baseline test',
    figure: 'Simulations without a calibration step',
    comparable: 'Signal equal to or above the data',
    smaller: 'Signal below the data',
    all: 'All simulations',
    selection: 'Highlight in the figure',
    scale: 'Angular scale as a percentage of the total.',
    links: [
      ['Research', 'Dark energy and H₀', '/research/expansion'],
      ['Observatories', 'Explore the 3D map of galaxies and clusters', '/observatorio#estruturas'],
      ['Author', 'Dener Pereira', '/autor'],
    ],
  },
} as const;

const dial = {x: 230, y: 194, inner: 62, outer: 148};

function polar(turn: number, radius: number) {
  const angle = 2 * Math.PI * (turn - .25);
  return [
    +(dial.x + radius * Math.cos(angle)).toFixed(3),
    +(dial.y + radius * Math.sin(angle)).toFixed(3),
  ].join(' ');
}

function annularSector(start: number, end: number) {
  const {inner, outer} = dial;
  const large = end - start > .5 ? 1 : 0;
  return `M${polar(start, outer)} A${outer} ${outer} 0 ${large} 1 ${polar(end, outer)}
    L${polar(end, inner)} A${inner} ${inner} 0 ${large} 0 ${polar(start, inner)} Z`;
}

const ticks = Array.from({length: 40}, (_, i) => {
  const turn = i / 40;
  return `M${polar(turn, i % 10 === 0 ? 153 : 158)} L${polar(turn, 165)}`;
}).join(' ');

const sectors = [
  {id: 'comparable', count: simulations.comparable, share, path: annularSector(0, share)},
  {id: 'smaller', count: simulations.total - simulations.comparable, share: 1 - share, path: annularSector(share, 1)},
] as const;

const bearings = {
  '--comparable-bearing': `${share * 180}deg`,
  '--smaller-bearing': `${(share - 1) * 180}deg`,
} as CSSProperties;

const horizonTicks = Array.from({length: 21}, (_, i) => {
  const x = 28 + i * 10;
  return `M${x} 86v${i % 5 === 0 ? 9 : 4}`;
}).join(' ');

function SimulationShare({locale}: {locale: Locale}) {
  const t = copy[locale];
  const integer = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en');
  const total = integer.format(simulations.total);

  return (
    <figure className={styles.figure} data-simulation-plate>
      <figcaption>
        <span className={styles.dataset}>{t.dataset}</span>
        <strong>{t.figure}</strong>
      </figcaption>
      <svg className={styles.dial} viewBox="0 0 460 388" aria-hidden="true">
        <defs>
          <pattern id="simulation-hatch" width="4" height="4" patternUnits="userSpaceOnUse">
            <path d="M0 3.5H4" stroke="#111e34" strokeOpacity=".34" />
          </pattern>
        </defs>
        <g className={styles.reticle} fill="none">
          <path d="M18 32V18H32 M428 18h14v14 M18 356v14h14 M428 370h14v-14" />
          <path d="M56 194H404 M230 19V369" strokeDasharray="2 4" />
          <circle cx={dial.x} cy={dial.y} r="166" />
          <path d={ticks} />
        </g>
        {sectors.map(({id, path}) => (
          <g key={id} data-sector={id} className={styles.sector}>
            <path d={path} fill="currentColor" />
            <path d={path} fill="url(#simulation-hatch)" />
          </g>
        ))}
        <g className={styles.reticle} fill="none">
          {[82, 103, 125, 148].map(r => <circle key={r} cx={dial.x} cy={dial.y} r={r} strokeOpacity=".42" />)}
          <circle cx={dial.x} cy={dial.y} r={dial.inner} />
        </g>
        <circle cx={dial.x} cy={dial.y} r="60" className={styles.dialCenter} />
        <g className={styles.dialText} textAnchor="middle">
          <text x="230" y="22">0%</text>
          <text x="425" y="198">25%</text>
          <text x="230" y="375">50%</text>
          <text x="35" y="198">75%</text>
          <text x="230" y="177" className={styles.sampleLabel}>N</text>
          <text x="230" y="207" className={styles.sampleSize}>{total}</text>
        </g>
        <path data-simulation-needle className={styles.needle} style={bearings} d="M226 31 230 38 234 31" />
      </svg>
      <fieldset className={styles.readout}>
        <legend>{t.selection}</legend>
        <label>
          <input type="radio" name="simulation-selection" value="all" defaultChecked />
          <span>{t.all}</span>
          <strong>{total}</strong>
        </label>
        {sectors.map(({id, count, share: proportion}) => (
          <label key={id}>
            <input type="radio" name="simulation-selection" value={id} />
            <span>{t[id]}</span>
            <strong>
              {integer.format(count)} <small>{percent(proportion, locale)}</small>
            </strong>
          </label>
        ))}
      </fieldset>
      <p className={styles.scale}>{t.scale}</p>
    </figure>
  );
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '', copy[locale].title, copy[locale].introduction) : {};
}

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];

  return (
    <div className={styles.home}>
      <ExpansionBookmark locale={locale}/>
      <div className={styles.cover} data-atlas-cover>
        <div className={`wrap ${styles.lead}`}>
          <h1>{t.title}</h1>
          <p className={styles.introduction}>{t.introduction}</p>
          <Link data-results-cta className={styles.explore} href={href(locale, '/results')} prefetch={false}>
            {locale === 'pt' ? 'Explorar resultados' : 'Explore results'} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <figure className={styles.horizon}>
          <picture>
            <source media="(max-width: 48rem)" srcSet="/images/la-silla-horizon-760.webp" />
            {/* Pre-sized local sources let the browser select the photograph without on-demand processing. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/la-silla-horizon-1600.webp" width="1600" height="592"
              alt={t.horizonAlt} fetchPriority="high" />
          </picture>
          <svg className={styles.horizonMarks} viewBox="0 0 256 128" aria-hidden="true" focusable="false">
            <path d="M28 65h200 M128 20v54 M28 55V43h12 M228 55V43h-12 M28 104v12h12 M228 104v12h-12" />
            <path d={horizonTicks} />
            <circle cx="128" cy="65" r="20" />
          </svg>
          <figcaption className={`wrap ${styles.horizonCredit}`}>
            <span>{t.horizonName} · {t.horizonTreatment}</span>
            <a href={horizon.source}>{horizon.credit}</a>
          </figcaption>
        </figure>
      </div>
      <div className="wrap">
        <div className={styles.spread}>
          <section className={styles.feature} aria-labelledby="featured-result">
            <p className={styles.kicker}>{t.featured}</p>
            <h2 id="featured-result"><strong>{percent(share, locale)}</strong> {t.finding}</h2>
          </section>
          <SimulationShare locale={locale} />
          <div className={styles.methodology}>
            <p className={styles.method}>{t.method}</p>
            <a className={styles.source} href={simulations.source}>{t.sourceLabel} <span aria-hidden="true">→</span></a>
          </div>
        </div>
        <HomeChapters locale={locale} />
        <nav className={styles.links} aria-label={locale === 'pt' ? 'Explore o NEXO' : 'Explore NEXO'}>
          {t.links.map(([title, detail, path]) => (
            <Link key={path} href={href(locale, path)} prefetch={false}>
              <strong>{title}</strong>
              <span>{detail}</span>
              <span className={styles.arrow} aria-hidden="true">→</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
