import Link from 'next/link';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {DesiObservatory} from '@/components/DesiObservatory';
import {ExpansionBookmark} from '@/components/ExpansionBookmark';
import {RedshiftFigure} from '@/components/RedshiftFigure';
import {notFound} from 'next/navigation';
import {getCatalogueIndex} from '@/lib/catalogue-index';
import {getResults} from '@/lib/data';
import {fmtDate, isLocale, type Locale} from '@/lib/i18n';
import {hoytPantheon} from '@/lib/pantheon-source';
import {href, pageMeta} from '@/lib/seo';
import {HomeChapters} from './home-chapters';
import styles from './research-home.module.css';

const cmbComparisons = [
  {configuration: 'Planck PR4', delta: 12.81, sigma: 3.15},
  {configuration: 'P-ACT', delta: 12.43, sigma: 3.09},
  {configuration: 'SPT-3G D1', delta: 12.33, sigma: 3.08},
  {configuration: 'ACT DR6 + SPT-3G', delta: 12.70, sigma: 3.13},
] as const;

const calibrationDate = '2026-12-03';
const calibrationComparisons = [
  {compilation: 'DES-Dovekie', fixed: 14.117, free: 1.041},
  {compilation: 'Pantheon+ · Hoyt+2026', fixed: 10.839, free: 3.980},
] as const;
const summariesPath = '/public-test-summaries.json';
const summariesSha = () => createHash('sha256').update(readFileSync('public' + summariesPath)).digest('hex');

const copy = {
  pt: {
    title: ['O Universo', 'em expansão'],
    seoTitle: 'Energia escura e expansão do Universo',
    introduction: 'O NEXO investiga como o Universo se expande e quanto essa resposta depende da calibração das observações.',
    featured: '01 · Expansão / supernovas Ia',
    finding: 'Duas calibrações reduzem o ganho do CPL',
    resultCondition: 'Ao liberar juntos o degrau do DES em z = 0,1 e a escala de recombinação.',
    evidence: 'Método, calibrações e comparação com o CMB',
    byRedshift: 'Ganho do CPL por corte de redshift',
    method: 'O ajuste combina BAO do DESI DR2 e CMB do Planck 2018, ACT DR6 e SPT-3G D1, usando uma compilação de supernovas por vez. Variamos juntos o degrau de calibração em z = 0,1 e o parâmetro de massa do elétron no Universo primordial, que desloca a época da recombinação.',
    scope: 'Nos dois casos, Δχ² = χ²(ΛCDM) − χ²(CPL). O manuscrito submetido à Physics of the Dark Universe mede a sensibilidade do ajuste a essas escolhas.',
    manuscript: 'Ver o registro do manuscrito',
    fixed: 'Fixos', free: 'Livres',
    calibrations: 'Ganho do CPL sobre ΛCDM, em Δχ²',
    tableSource: 'Fonte da tabela corrigida de Pantheon+',
    coverAction: 'Ler o destaque de expansão',
    work: 'Trabalhos de dezembro',
    recent: [
      {title: 'Seis testes no céu de micro-ondas', state: 'Teste de grande escala', detail: 'Seis estatísticas pré-registradas no mapa SMICA do Planck são confrontadas com simulações de ΛCDM. O teste da estatística mais extrema considera que seis foram examinadas.', action: 'Explorar o mapa do Planck', path: '/observatorio#cmb'},
      {title: 'Andrômeda × Gaia DR4', state: 'Manuscrito submetido', detail: 'O movimento das supergigantes azuis de Andrômeda ajuda a avaliar como a calibração astrométrica altera as trajetórias simuladas da Via Láctea e de Andrômeda.', action: 'Conhecer a pesquisa do Grupo Local', path: '/research/local-group'},
    ],
    sourceLabel: 'Ler o registro do CMB',
    sourceSlug: 'w0-wa-com-cmb-medido-do-solo',
    dataset: 'BAO DESI DR2 + Pantheon+ (DES travado)',
    comparison: 'Comparação por configuração do CMB',
    configuration: 'Configuração',
    significance: 'σ local',
    reference: 'Nesta comparação separada, o ponto zero do DES ficou fixado ao dos demais levantamentos no Pantheon+ corrigido por Hoyt et al. Os 3,13σ são locais à combinação ACT+SPT, sem os espectros primários do Planck, para dois parâmetros adicionais. A análise não estima a significância global entre as configurações testadas.',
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
    title: ['The expanding', 'Universe'],
    seoTitle: 'Dark energy and the expansion of the Universe',
    introduction: 'NEXO studies how the Universe expands and how much the answer depends on the calibration of observations.',
    featured: '01 · Expansion / Type Ia supernovae',
    finding: 'Two calibrations reduce the CPL fit gain',
    resultCondition: 'With the DES step at z = 0.1 and the recombination scale both free.',
    evidence: 'Methods, calibrations and CMB comparison',
    byRedshift: 'CPL fit gain by redshift cut',
    method: 'The fit combines DESI DR2 BAO and CMB data from Planck 2018, ACT DR6 and SPT-3G D1, using one supernova compilation at a time. We varied both the calibration step at z = 0.1 and the early-Universe electron-mass parameter, which shifts the epoch of recombination.',
    scope: 'In both cases, Δχ² = χ²(ΛCDM) − χ²(CPL). The manuscript submitted to Physics of the Dark Universe measures how sensitive the fit is to these choices.',
    manuscript: 'View the manuscript record',
    fixed: 'Fixed', free: 'Free',
    calibrations: 'CPL fit improvement over ΛCDM, in Δχ²',
    tableSource: 'Corrected Pantheon+ table source',
    coverAction: 'Read the expansion result',
    work: 'December research',
    recent: [
      {title: 'Six tests of the microwave sky', state: 'Large-scale test', detail: 'Six preregistered statistics on the Planck SMICA map are compared with ΛCDM simulations. The test of the most extreme statistic accounts for all six comparisons.', action: 'Explore the Planck map', path: '/observatorio#cmb'},
      {title: 'Andromeda × Gaia DR4', state: 'Submitted manuscript', detail: 'The motion of Andromeda’s blue supergiants is used to assess how astrometric calibration affects simulated trajectories of the Milky Way and Andromeda.', action: 'Explore the Local Group research', path: '/research/local-group'},
    ],
    sourceLabel: 'Read the CMB result',
    sourceSlug: 'w0-wa-with-ground-based-cmb',
    dataset: 'DESI DR2 BAO + Pantheon+ (DES zero point tied)',
    comparison: 'Comparison by CMB configuration',
    configuration: 'Configuration',
    significance: 'Local σ',
    reference: 'In this separate comparison, the DES zero point was tied to that of the other surveys in the Hoyt et al. corrected Pantheon+ compilation. The 3.13σ value is local to the ACT+SPT fit without the primary Planck spectra, for two additional parameters. The analysis provides no global significance across the configurations tested.',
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

function IntegrityLine({path, sha256, label}: {path: string; sha256: string; label: string}) {
  return <a className={styles.integrity} href={path} title={`SHA-256 ${sha256}`}>
    <span>SHA-256 {sha256.slice(0, 8)}…{sha256.slice(-4)}</span> · {label}
  </a>;
}

function CmbComparison({locale, summarySha}: {locale: Locale; summarySha: string}) {
  const t = copy[locale];
  const decimal = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (
    <figure className={styles.figure} data-cmb-plate>
      <figcaption className={styles.dataset}>{t.dataset}</figcaption>
      <IntegrityLine path={summariesPath} sha256={summarySha} label={locale === 'pt' ? 'Registro público' : 'Public record'} />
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
  return isLocale(locale) ? pageMeta(locale, '', copy[locale].seoTitle, copy[locale].introduction) : {};
}

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const pt = locale === 'pt';
  const records = getResults();
  const questions = getCatalogueIndex(records).length;
  const summarySha = summariesSha();
  const count = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB');
  const delta = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const dovekie = calibrationComparisons[0];

  return (
    <div className={styles.home}>
      <ExpansionBookmark locale={locale}/>
      <div className={styles.cover} data-atlas-cover>
        <div className={styles.lead}>
          <div className={styles.leadCopy}>
            <h1><span>{t.title[0]}</span>{' '}<span>{t.title[1]}</span></h1>
            <p className={styles.introduction}>{t.introduction}</p>
            <div className={styles.coverActions}>
              <Link data-results-cta className={styles.explore} href={href(locale, '/results')} prefetch={false}>
                {pt ? 'Explorar resultados' : 'Explore results'} <span aria-hidden="true">→</span>
              </Link>
              <a className={styles.source} href="#featured-result">{t.coverAction} <span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <dl className={styles.telemetry}>
            <div><dt>{pt ? 'Registros públicos' : 'Public records'}</dt>{' '}<dd>{count.format(records.length)}</dd></div>
            <div><dt>{pt ? 'Perguntas no catálogo' : 'Catalogue questions'}</dt>{' '}<dd>{count.format(questions)}</dd></div>
            <div><dt>{pt ? 'Destaque atualizado' : 'Featured update'}</dt>{' '}<dd><time dateTime={calibrationDate}>{fmtDate(calibrationDate, locale)}</time></dd></div>
          </dl>
        </div>
        <div className={styles.instrument}>
          <DesiObservatory locale={locale} manual />
        </div>
      </div>
      <div className="wrap">
        <section className={styles.expansion} aria-labelledby="featured-result" data-calibration-feature>
          <div className={styles.result}>
            <div className={styles.resultIntro}>
              <p className={styles.kicker}>{t.featured} <span aria-hidden="true">·</span> <time dateTime={calibrationDate}>{fmtDate(calibrationDate, locale)}</time></p>
              <h2 id="featured-result">{t.finding}</h2>
              <Link className={styles.source} href={href(locale, '/publications#dde-supernova-recombination')} prefetch={false}>{t.manuscript} <span aria-hidden="true">→</span></Link>
            </div>
            <div className={styles.keyResult}>
              <p className={styles.dataset}>{dovekie.compilation} · {t.calibrations}</p>
              <p className={styles.keyNumber} data-calibration-key>
                {delta.format(dovekie.fixed)} <span className="sr-only">{pt ? 'para' : 'to'}</span>
                <span aria-hidden="true">→</span> {delta.format(dovekie.free)}
              </p>
              <p className={styles.method}>{t.resultCondition}</p>
            </div>
          </div>
          <details className={styles.disclosure}>
            <summary>{t.evidence}</summary>
            <div className={styles.spread}>
              <div className={styles.feature}>
                <IntegrityLine path={href(locale, '/data') + '#pantheon-provenance'} sha256={hoytPantheon.sha256} label={t.tableSource} />
                <table className={styles.comparison}>
                  <caption>{t.calibrations}</caption>
                  <thead><tr>
                    <th scope="col">{pt ? 'Supernovas' : 'Supernovae'}</th>
                    <th scope="col">μ, δ<sub>low</sub> {t.fixed.toLowerCase()}</th>
                    <th scope="col">μ, δ<sub>low</sub> {t.free.toLowerCase()}</th>
                  </tr></thead>
                  <tbody>{calibrationComparisons.map(row => <tr key={row.compilation}>
                    <th scope="row">{row.compilation}</th><td>{delta.format(row.fixed)}</td><td>{delta.format(row.free)}</td>
                  </tr>)}</tbody>
                </table>
                <p className={styles.method}>{t.method}</p>
                <p className={styles.method}>{t.scope}</p>
              </div>
              <CmbComparison locale={locale} summarySha={summarySha} />
            </div>
          </details>
          <details className={styles.disclosure}>
            <summary>{t.byRedshift}</summary>
            <div className={styles.redshift}><RedshiftFigure locale={locale} /></div>
          </details>
        </section>
        <section className={styles.highlights} aria-labelledby="home-december">
          <h2 id="home-december">{t.work}</h2>
          <div className={`${styles.highlightGrid} ${styles.recentGrid}`}>
            {t.recent.map(({title, state, detail, action, path}) => <article className={styles.highlight} key={path}>
              <p className={styles.kicker}>{state}</p>
              <h3>{title}</h3>
              <p className={styles.method}>{detail}</p>
              <Link className={styles.source} href={href(locale, path)} prefetch={false}>{action} <span aria-hidden="true">→</span></Link>
            </article>)}
          </div>
        </section>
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
