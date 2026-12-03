import Link from 'next/link';
import {ExpansionBookmark} from '@/components/ExpansionBookmark';
import {notFound} from 'next/navigation';
import {isLocale, type Locale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';
import {HomeChapters} from './home-chapters';
import styles from './research-home.module.css';

const cmbComparisons = [
  {configuration: 'Planck PR4', delta: 12.81, sigma: 3.15},
  {configuration: 'P-ACT', delta: 12.43, sigma: 3.09},
  {configuration: 'SPT-3G D1', delta: 12.33, sigma: 3.08},
  {configuration: 'ACT DR6 + SPT-3G', delta: 12.70, sigma: 3.13},
] as const;

const horizon = {
  source: 'https://www.eso.org/public/images/potw2217a/',
  credit: 'ESO/P. Horálek',
} as const;

const copy = {
  pt: {
    title: 'Energia escura e expansão do Universo',
    introduction: 'O NEXO investiga como o Universo se expande e quanto essa resposta depende da calibração das observações.',
    horizonAlt: 'A Via Láctea sobre o Observatório de La Silla, com a cúpula do telescópio de 3,6 m à direita.',
    horizonName: 'La Silla, Chile',
    horizonTreatment: 'Recorte em azul',
    featured: 'Resultado do NEXO em manuscrito submetido',
    finding: 'O ganho de ajuste da energia escura variável cai ao liberar duas calibrações',
    fitGain: '14,1 → 1,0',
    method: 'No ajuste conjunto com BAO do DESI DR2, supernovas DES-Dovekie e CMB do Planck 2018, ACT DR6 e SPT-3G D1, o ganho do modelo CPL em relação ao ΛCDM caiu de Δχ² = 14,1 para 1,0 quando o degrau de calibração das supernovas DES e a escala de recombinação foram deixados livres.',
    scope: 'O resultado mede a sensibilidade do ajuste às calibrações nesse conjunto de dados.',
    sourceLabel: 'Ler o registro do CMB',
    sourceSlug: 'w0-wa-com-cmb-medido-do-solo',
    dataset: 'Comparação separada · BAO DESI DR2 + supernovas',
    comparison: 'Comparação por configuração do CMB',
    configuration: 'Configuração',
    significance: 'σ local',
    reference: 'Com a calibração de supernovas fixada nesta outra comparação, ACT e SPT deram 3,13σ local, sem o CMB primário do Planck. A significância corresponde a dois parâmetros adicionais.',
    highlights: 'Outras observações',
    cards: [
      {
        title: 'He II nebular em galáxias pobres em metais',
        metric: '0,0089',
        detail: 'Razão He II/Hβ no empilhamento de 69 galáxias formadoras de estrelas do DESI DR1 selecionadas com 12+log(O/H) < 8,0 pela calibração N2. Intervalo de 95% de 0,0068 a 0,0113.',
        label: 'Ler o resultado de He II',
        path: '/results/he-ii-em-galaxias-pobres-em-metais',
      },
      {
        title: 'Crescimento de estruturas no eROSITA',
        metric: '2,18 → 0,35σ',
        detail: 'A significância nominal da inclinação de S₈ cai ao retirar o intervalo de maior redshift. O diagnóstico exploratório usa cinco intervalos publicados e seus erros diagonais.',
        label: 'Ler o diagnóstico do eROSITA',
        path: '/results/erosita-s8-em-funcao-do-redshift',
      },
      {
        title: 'GN1242645 · Uma luz de 13,5 bilhões de anos. Ou um impostor?',
        metric: 'z ≈ 13,8',
        detail: 'O melhor ajuste fotométrico do JADES DR5 aponta para uma galáxia remota. A reanálise do NEXO mediu o sinal do JWST e encontrou uma alternativa poeirenta mais próxima que ainda é compatível com os dados.',
        label: 'Explorar a evidência de GN1242645',
        path: '/objects/gn1242645',
      },
    ],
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
    featured: 'NEXO result in a submitted manuscript',
    finding: 'The fit gain for evolving dark energy falls when two calibrations vary',
    fitGain: '14.1 → 1.0',
    method: 'In the joint fit to DESI DR2 BAO, DES-Dovekie supernovae and CMB data from Planck 2018, ACT DR6 and SPT-3G D1, the CPL fit improvement over ΛCDM fell from Δχ² = 14.1 to 1.0 when the DES supernova calibration step and the recombination scale were allowed to vary.',
    scope: 'This result measures how sensitive the fit is to calibration choices for this combination of data.',
    sourceLabel: 'Read the CMB result',
    sourceSlug: 'w0-wa-with-ground-based-cmb',
    dataset: 'Separate comparison · DESI DR2 BAO + supernovae',
    comparison: 'Comparison by CMB configuration',
    configuration: 'Configuration',
    significance: 'Local σ',
    reference: 'With the supernova calibration fixed in this separate comparison, ACT and SPT gave a local 3.13σ without primary Planck CMB. The significance is for two additional parameters.',
    highlights: 'Other observations',
    cards: [
      {
        title: 'Nebular He II in metal-poor galaxies',
        metric: '0.0089',
        detail: 'He II/Hβ in the stack of 69 DESI DR1 star-forming galaxies selected at 12+log(O/H) < 8.0 on the N2 calibration. The 95% interval is 0.0068 to 0.0113.',
        label: 'Read the He II result',
        path: '/results/he-ii-in-metal-poor-galaxies',
      },
      {
        title: 'Structure growth in eROSITA',
        metric: '2.18 → 0.35σ',
        detail: 'The nominal S₈ slope significance drops when the highest-redshift bin is removed. This exploratory diagnostic uses five published bins and their diagonal errors.',
        label: 'Read the eROSITA diagnostic',
        path: '/results/erosita-s8-as-a-function-of-redshift',
      },
      {
        title: 'GN1242645 · Light from 13.5 billion years ago. Or an impostor?',
        metric: 'z ≈ 13.8',
        detail: 'The JADES DR5 photometric best fit points to a distant galaxy. NEXO remeasured the JWST signal and found that a nearer, dusty galaxy is still compatible with the data.',
        label: 'Explore the GN1242645 evidence',
        path: '/objects/gn1242645',
      },
    ],
    links: [
      ['Research', 'Dark energy and H₀', '/research/expansion'],
      ['Observatories', 'Explore the 3D map of galaxies and clusters', '/observatorio#estruturas'],
      ['Author', 'Dener Pereira', '/autor'],
    ],
  },
} as const;

const horizonTicks = Array.from({length: 21}, (_, i) => {
  const x = 28 + i * 10;
  return `M${x} 86v${i % 5 === 0 ? 9 : 4}`;
}).join(' ');

function CmbComparison({locale}: {locale: Locale}) {
  const t = copy[locale];
  const decimal = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (
    <figure className={styles.figure} data-cmb-plate>
      <figcaption className={styles.dataset}>{t.dataset}</figcaption>
      <table className={styles.comparison}>
        <caption>{t.comparison}</caption>
        <thead>
          <tr>
            <th scope="col">{t.configuration}</th>
            <th scope="col">Δχ²</th>
            <th scope="col">{t.significance}</th>
          </tr>
        </thead>
        <tbody>
          {cmbComparisons.map(({configuration, delta, sigma}) => (
            <tr key={configuration}>
              <th scope="row">{configuration}</th>
              <td>{decimal.format(delta)}</td>
              <td>{decimal.format(sigma)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.comparisonNote}>{t.reference}</p>
      <Link className={styles.comparisonLink} href={href(locale, '/results/' + t.sourceSlug)} prefetch={false}>
        {t.sourceLabel} <span aria-hidden="true">→</span>
      </Link>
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
          <section className={styles.feature} aria-labelledby="featured-result" data-calibration-feature>
            <p className={styles.kicker}>{t.featured}</p>
            <h2 id="featured-result">{t.finding}</h2>
            <p className={styles.fitGain}>Δχ² <strong>{t.fitGain}</strong></p>
          </section>
          <CmbComparison locale={locale} />
          <div className={styles.methodology}>
            <p className={styles.method}>{t.method}</p>
            <p className={styles.method}>{t.scope}</p>
          </div>
        </div>
        <section className={styles.highlights} aria-labelledby="other-observations">
          <h2 id="other-observations">{t.highlights}</h2>
          <div className={styles.highlightGrid}>
            {t.cards.map(({title, metric, detail, label, path}) => (
              <article key={path} className={styles.highlight}>
                <h3>{title}</h3>
                <p className={styles.metric}>{metric}</p>
                <p className={styles.method}>{detail}</p>
                <Link className={styles.source} href={href(locale, path)} prefetch={false}>
                  {label} <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </section>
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
