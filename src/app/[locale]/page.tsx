import {BRAND_NAME} from '@/lib/brand';
import {FieldStudy} from '@/components/FieldStudy';
import {ObservationIndex} from '@/components/ObservationIndex';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {FigureExport} from '@/components/FigureExport';
import {SimulationGuide} from '@/components/SimulationGuide';
import {CampaignCards} from '@/components/CampaignCards';
import {Arrow} from '@/components/Arrow';
import {ExpansionBookmark} from '@/components/ExpansionBookmark';
import {IMAGE_CREDITS} from '@/lib/campaigns';
import {isLocale, pick, type Locale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';
import styles from './home.module.css';

const images=['desi-tile','/observatory/sky/milky-way.svg','abell370-ls','/observatory/sky/act.png'] as const;
const simulations = {total: 10_000, comparable: 6_480, source: 'https://doi.org/10.5281/zenodo.23934478'} as const;
const share = simulations.comparable / simulations.total;

function percent(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {style: 'percent', maximumFractionDigits: 1}).format(value);
}

const copy = {
  pt: {
    title: BRAND_NAME,
    introduction: 'Estudamos a expansão do Universo, o movimento de Andrômeda e o fundo cósmico de micro-ondas com dados públicos do DESI, do Gaia e do Planck.',
    explore: 'Explorar resultados',
    heroCredit: 'Fatia do céu com 31.845 galáxias do DESI DR1. Cada ponto é uma galáxia.',
    about: 'O NEXO Research Institute é um instituto independente fundado e dirigido por Dener Pereira. Trabalha com levantamentos públicos de galáxias, estrelas e do fundo cósmico de micro-ondas. O catálogo reúne os resultados, os métodos e as fontes de dados.',
    facts: [['Área', 'Cosmologia observacional'], ['Dados', 'DESI, Gaia, JWST, Euclid, Planck'], ['Código', 'Python e CAMB'], ['Licenças', 'MIT e CC BY 4.0']],
    shortcutsLabel: 'Explore o NEXO',
    shortcuts: [
      ['Pesquisa', 'Campanhas em andamento', '/campaigns'],
      ['Observatórios', 'Galáxias em 3D e mapas da CMB', '/observatorio#estruturas'],
      ['Instituto', 'Como trabalhamos', '/methods'],
    ],
    programs: 'Programas de pesquisa',
    tiles: [
      ['Expansão', 'Energia escura, supernovas e as medidas do DESI.', '/research/expansion', 'desi'],
      ['Grupo Local', 'A Via Láctea, Andrômeda e suas vizinhas em 3D.', '/research/local-group', 'm31'],
      ['Galáxias', 'Lentes gravitacionais e galáxias distantes do JWST.', '/research/galaxies', 'lens'],
      ['Ferramentas', 'CAMB Next e pacotes de análise disponíveis.', '/code', 'cmb'],
    ],
    campaigns: 'Campanhas de pesquisa',
    campaignsLead: 'Conheça a pergunta e o resultado de cada campanha. Os links levam ao código e aos arquivos disponíveis.',
    allCampaigns: 'Todas as campanhas',
    featured: 'Resultado em destaque',
    question: 'O brilho das supernovas muda de forma abrupta?',
    finding: 'das simulações sem degrau igualaram ou superaram o sinal observado nas supernovas',
    method: 'No Pantheon+, procuramos uma mudança abrupta no brilho padronizado em 62 cortes de redshift. Flutuações estatísticas produziram sinais tão fortes quanto o dos dados em 6.480 das 10.000 simulações.',
    sourceLabel: 'Dados e figuras no Zenodo',
    figure: 'Simulações sem degrau de calibração',
    comparable: 'Sinal igual ou maior que nos dados',
    smaller: 'Sinal menor que nos dados',
  },
  en: {
    title: BRAND_NAME,
    introduction: 'We study the expansion of the Universe, the motion of Andromeda and the cosmic microwave background with public data from DESI, Gaia and Planck.',
    explore: 'Explore results',
    heroCredit: 'A slice of the sky with 31,845 galaxies from DESI DR1. Each point is a galaxy.',
    about: 'Dener Pereira founded and directs the independent NEXO Research Institute. It works with public surveys of galaxies, stars and the cosmic microwave background. The catalogue brings together findings, methods and data sources.',
    facts: [['Field', 'Observational cosmology'], ['Data', 'DESI, Gaia, JWST, Euclid, Planck'], ['Code', 'Python and CAMB'], ['Licences', 'MIT and CC BY 4.0']],
    shortcutsLabel: 'Explore NEXO',
    shortcuts: [
      ['Research', 'Campaigns in progress', '/campaigns'],
      ['Observatories', '3D galaxies and CMB maps', '/observatorio#estruturas'],
      ['Institute', 'How we work', '/methods'],
    ],
    programs: 'Research programmes',
    tiles: [
      ['Expansion', 'Dark energy, supernovae and the DESI measurements.', '/research/expansion', 'desi'],
      ['Local Group', 'The Milky Way, Andromeda and their neighbours in 3D.', '/research/local-group', 'm31'],
      ['Galaxies', 'Gravitational lenses and distant JWST galaxies.', '/research/galaxies', 'lens'],
      ['Tools', 'CAMB Next and available analysis packages.', '/code', 'cmb'],
    ],
    campaigns: 'Research campaigns',
    campaignsLead: 'Explore the question and findings of each campaign. Follow the links to available code and files.',
    allCampaigns: 'All campaigns',
    featured: 'Featured result',
    question: 'Is there an abrupt change in supernova brightness?',
    finding: 'of simulations without a step matched or exceeded the signal seen in the supernova data',
    method: 'In Pantheon+, we searched for an abrupt change in standardised brightness at 62 redshift cuts. Statistical fluctuations produced a signal at least as strong as the one in the data in 6,480 out of 10,000 simulations.',
    sourceLabel: 'Data and figures on Zenodo',
    figure: 'Simulations without a calibration step',
    comparable: 'Signal equal to or above the data',
    smaller: 'Signal below the data',
  },
} as const;

function SimulationShare({locale}: {locale: Locale}) {
  const t = copy[locale];
  // The 50 × 20 matrix shows frequencies, not positions of supernovae.
  // Draw the 1,000 marks as two SVG patterns instead of 1,000 DOM elements.
  const columns = 50, rows = 20, cell = 8;
  const perDot = simulations.total / (columns * rows);
  const dots = simulations.comparable / perDot;
  const splitX = Math.floor(dots / rows) * cell;
  const splitY = dots % rows * cell;
  const width = columns * cell, height = rows * cell;
  const note = locale === 'pt' ? `Cada ponto representa ${perDot} simulações.` : `Each dot represents ${perDot} simulations.`;
  const counts = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en');
  const smaller = simulations.total - simulations.comparable;
  return (
    <SimulationGuide className={styles.figure}>
      <figcaption><strong>{t.figure}</strong> <span>{note}</span></figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${percent(share,locale)}: ${t.comparable}. ${percent(1 - share,locale)}: ${t.smaller}.`}>
        <defs>
          <pattern id="sim-match" width={cell} height={cell} patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="3" fill="currentColor" />
          </pattern>
          <pattern id="sim-other" width={cell} height={cell} patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="2.35" fill="none" stroke="var(--muted)" strokeWidth="1.3" />
          </pattern>
        </defs>
        <path fill="url(#sim-match)" d={`M0 0H${splitX + cell}V${splitY}H${splitX}V${height}H0Z`} />
        <path fill="url(#sim-other)" d={`M${splitX + cell} 0H${width}V${height}H${splitX}V${splitY}h${cell}Z`} />
      </svg>
      <ul className={styles.legend}>
        <li><span /><strong>{percent(share, locale)}</strong> {t.comparable} <b>{counts.format(simulations.comparable)}</b></li>
        <li><span /><strong>{percent(1 - share, locale)}</strong> {t.smaller} <b>{counts.format(smaller)}</b></li>
      </ul>
      <FigureExport analysis="PantheonPlus" figureId="zenodo-23934478" locale={locale} title={'Pantheon+ · '+t.figure} note={t.method} source={simulations.source}
        unit={locale==='pt'?'simulações':'simulations'}
        points={[{label:t.comparable,value:simulations.comparable,selected:true},{label:t.smaller,value:simulations.total-simulations.comparable,second:true}]} />
    </SimulationGuide>
  );
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return {...pageMeta(locale, '', BRAND_NAME, copy[locale].introduction), title: {absolute: BRAND_NAME}};
}

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const pt = locale === 'pt';
  const [before, after] = t.title.split('NEXO');

  return (
    <div className={styles.home}>
      <ExpansionBookmark locale={locale}/>
      <section className={styles.hero} data-hero>
        <div className={`wrap ${styles.heroInner}`}>
          <div className={styles.heroText}>
            <p className={styles.edition}>{locale==='pt'?'Cosmologia observacional':'Observational cosmology'}</p>
            <h1>{before}<span>NEXO</span>{after}</h1>
            <p className={styles.introduction}>{t.introduction}</p>
            <div className={styles.actions}>
              <Link data-results-cta className={styles.explore} href={href(locale, '/results')} prefetch={false}>
                {t.explore} <Arrow />
              </Link>
              <a href="#featured-result">{pt?'Ver o destaque':'Featured result'} <span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <div className={styles.inset}>
            <FieldStudy locale={locale}>
              <picture>
                <source type="image/webp" srcSet="/imagery/responsive/desi-hero-960.webp 960w, /imagery/responsive/desi-hero-1440.webp 1440w, /imagery/responsive/desi-hero-1800.webp 1800w"
                  sizes="(min-width: 86rem) 42rem, (min-width: 53rem) 49vw, 92vw" />
                <img src="/imagery/desi-hero.jpg" width="1800" height="1000" alt="" fetchPriority="high" className={styles.sky} />
              </picture>
            </FieldStudy>
            <noscript><a className={styles.source} href="/imagery/desi-hero.jpg">{pt?'Ampliar campo':'Enlarge field'}</a></noscript>
            <Link id="desi-caption" className={styles.plate} href={href(locale,'/observatorio#estruturas')} prefetch={false}>
              <span>{t.heroCredit}</span> <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <section data-atlas-chapter id="featured-result" data-feature-study className={`wrap ${styles.feature}`} aria-labelledby="featured-question">
        <div>
          <p className={styles.kicker}>{t.featured} <span aria-hidden="true">/</span> Pantheon+</p>
          <h2 id="featured-question">{t.question}</h2>
          <p className={styles.method}>{t.method}</p>
          <details className={styles.interpret}>
            <summary>{pt?'Como interpretar os 64,8%?':'What does 64.8% mean?'}</summary>
            <p>{pt?'Em 6.480 das 10.000 simulações sem mudança abrupta, a busca pelos mesmos 62 cortes encontrou um sinal pelo menos tão forte quanto o observado. O percentual descreve a frequência desse resultado nas simulações. A probabilidade de existir um degrau físico exigiria outra análise.':'In 6,480 of 10,000 simulations without a step, searching the same 62 cuts found a signal at least as strong as the observed one. This percentage describes the frequency of such outcomes in simulations. Estimating the probability of a physical step would require a different analysis.'}</p>
          </details>
          <a className={styles.source} href={simulations.source}>{t.sourceLabel} <Arrow out /></a>
        </div>
        <div>
          <p className={styles.stat}><strong>{percent(share, locale)}</strong> {t.finding}.</p>
          <SimulationShare locale={locale} />
        </div>
      </section>

      <nav className={`wrap ${styles.shortcuts}`} aria-label={t.shortcutsLabel}>
        {t.shortcuts.map(([kicker, title, path]) => (
          <Link key={path} href={href(locale, path)} prefetch={false}>
            <span className={styles.kicker}>{kicker}</span>
            <strong>{title} <Arrow /></strong>
          </Link>
        ))}
      </nav>

      <section className={`wrap ${styles.block}`} data-atlas-chapter aria-labelledby="programmes">
        <h2 id="programmes" data-reveal>{t.programs}</h2>
        <div className={styles.tiles}>
          {t.tiles.map(([title, detail, path, image], index) => (
            <Link key={path} href={href(locale, path)} prefetch={false} className={styles.tile} data-image={image} data-reveal style={{'--i': index} as React.CSSProperties}>
              <span className={styles.frame}><img src={images[index]!.startsWith('/')?images[index]:'/imagery/' + images[index]+'.jpg'} loading="lazy" alt=""
                srcSet={images[index]!.startsWith('/')?undefined:[400,800].map(w=>'/imagery/responsive/'+images[index]+'-'+w+'.webp '+w+'w').join(', ')}
                sizes="(min-width: 86rem) 19rem, (min-width: 62rem) 23vw, (min-width: 38rem) 45vw, 92vw" /></span>
              <div>
              <span className={styles.go}><Arrow /></span>
              <strong><span className={styles.kicker} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{title}</strong>
              <span>{detail}</span>
              <small>{['DESI DR1 · DESI Collaboration','Pace · LVDB v1.1.3','Abell 370 · Legacy Surveys DR10','ACT DR6.02 · PA5 · 150 GHz'][index]}</small>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className={`wrap ${styles.block}`} data-atlas-chapter aria-labelledby="campaigns">
        <div className={styles.blockIntro} data-reveal>
          <h2 id="campaigns">{t.campaigns}</h2>
          <p className={styles.lead}>{t.campaignsLead}</p>
        </div>
        <CampaignCards locale={locale} limit={6}/>
        <p className={styles.more}>
          <Link href={href(locale, '/campaigns')} prefetch={false}>{t.allCampaigns} <Arrow /></Link>
        </p>
        <p className={styles.credit}>{pick(IMAGE_CREDITS, locale)}</p>
      </section>


      <ObservationIndex locale={locale}/>
      <section className={`wrap ${styles.library}`} data-atlas-chapter aria-labelledby="library-heading">
        <div data-reveal>
          <p className={styles.kicker}>{pt?'Ciência aberta':'Open science'}</p>
          <h2 id="library-heading">{pt?'Do resultado à reprodução':'From findings to reproduction'}</h2>
        </div>
        <div>
          {([
            ['/publications',pt?'Publicações':'Publications',pt?'Consulte artigos, DOI e fontes.':'Read papers and check their sources.'],
            ['/data',pt?'Dados e métodos':'Data and methods',pt?'Baixe o catálogo e confira sua origem.':'Download the catalogue and check its provenance.'],
            ['/contact',pt?'Colabore com o NEXO':'Work with NEXO',pt?'Proponha uma verificação independente.':'Propose an independent check.']
          ] as const).map(([path,title,detail],i)=><Link key={path} href={href(locale,path)} prefetch={false} data-reveal style={{'--i':i} as React.CSSProperties}>
            <strong>{title}</strong><span>{detail}</span><Arrow />
          </Link>)}
        </div>
      </section>
      <section className={`wrap ${styles.about}`}>
        <p data-reveal="left">{t.about}</p>
        <dl>
          {t.facts.map(([term, value], index) => <div key={term} data-reveal style={{'--i': index} as React.CSSProperties}><dt>{term}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>

    </div>
  );
}
