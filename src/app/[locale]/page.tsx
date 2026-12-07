import Link from 'next/link';
import {notFound} from 'next/navigation';
import {CampaignCards} from '@/components/CampaignCards';
import {CountPercent} from '@/components/CountPercent';
import {ExpansionBookmark} from '@/components/ExpansionBookmark';
import {HeroField} from '@/components/HeroField';
import {IMAGE_CREDITS} from '@/lib/campaigns';
import {isLocale, pick, type Locale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';
import styles from './home.module.css';

const simulations = {total: 10_000, comparable: 6_480, source: 'https://doi.org/10.5281/zenodo.23934478'} as const;
const share = simulations.comparable / simulations.total;

function percent(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {style: 'percent', maximumFractionDigits: 1}).format(value);
}

const SOURCES = ['DESI DR1', 'Gaia DR4', 'Planck', 'JWST', 'Euclid', 'SDSS', 'Pantheon+', 'CAMB'] as const;

const copy = {
  pt: {
    title: 'Pesquisa independente em cosmologia',
    introduction: 'Estudamos a expansão do Universo, o movimento de Andrômeda e o fundo cósmico de micro-ondas com dados públicos do DESI, do Gaia e do Planck.',
    explore: 'Explorar resultados',
    heroCredit: 'Fatia do céu com 31.845 galáxias do DESI DR1. Cada ponto é uma galáxia.',
    about: 'O NEXO Research é um instituto independente, fundado e dirigido por Dener Pereira. Trabalha com levantamentos públicos de galáxias, estrelas e do fundo cósmico de micro-ondas. O código e os arquivos de cada análise ficam disponíveis para download.',
    facts: [['Área', 'Cosmologia observacional'], ['Dados', 'DESI, Gaia, JWST, Euclid, Planck'], ['Código', 'Python e CAMB'], ['Licenças', 'MIT e CC BY 4.0']],
    shortcutsLabel: 'Explore o NEXO',
    shortcuts: [
      ['Pesquisa', 'Campanhas em andamento', '/campaigns'],
      ['Observatórios', 'Mapa 3D de galáxias e aglomerados', '/observatorio#estruturas'],
      ['Instituto', 'Como trabalhamos', '/methods'],
    ],
    programs: 'Programas de pesquisa',
    tiles: [
      ['Expansão', 'Energia escura, supernovas e as medidas do DESI.', '/research/expansion', 'desi'],
      ['Grupo Local', 'O movimento de Andrômeda medido com o Gaia DR4.', '/research/local-group', 'm31'],
      ['Galáxias', 'Lentes gravitacionais e galáxias distantes do JWST.', '/research/galaxies', 'lens'],
      ['Ferramentas', 'CAMB Next e os pacotes de cada análise.', '/code', 'cmb'],
    ],
    campaigns: 'Campanhas de pesquisa',
    campaignsLead: 'Cada campanha é uma análise com pergunta definida, código publicado e um pacote para download.',
    allCampaigns: 'Todas as campanhas',
    featured: 'Resultado',
    finding: 'das simulações sem degrau igualaram ou superaram o sinal observado nas supernovas',
    method: 'No Pantheon+, procuramos uma mudança abrupta no brilho padronizado em 62 cortes de redshift. Flutuações estatísticas produziram sinais tão fortes quanto o dos dados em 6.480 das 10.000 simulações.',
    sourceLabel: 'Dados e figuras no Zenodo',
    figure: 'Simulações sem degrau de calibração',
    comparable: 'Sinal igual ou maior que nos dados',
    smaller: 'Sinal menor que nos dados',
  },
  en: {
    title: 'Independent research in cosmology',
    introduction: 'We study the expansion of the Universe, the motion of Andromeda and the cosmic microwave background with public data from DESI, Gaia and Planck.',
    explore: 'Explore results',
    heroCredit: 'A slice of the sky with 31,845 galaxies from DESI DR1. Each point is a galaxy.',
    about: 'NEXO Research is an independent institute, founded and directed by Dener Pereira. It works with public surveys of galaxies, stars and the cosmic microwave background. The code and files of each analysis are available for download.',
    facts: [['Field', 'Observational cosmology'], ['Data', 'DESI, Gaia, JWST, Euclid, Planck'], ['Code', 'Python and CAMB'], ['Licences', 'MIT and CC BY 4.0']],
    shortcutsLabel: 'Explore NEXO',
    shortcuts: [
      ['Research', 'Campaigns in progress', '/campaigns'],
      ['Observatories', '3D map of galaxies and clusters', '/observatorio#estruturas'],
      ['Institute', 'How we work', '/methods'],
    ],
    programs: 'Research programmes',
    tiles: [
      ['Expansion', 'Dark energy, supernovae and the DESI measurements.', '/research/expansion', 'desi'],
      ['Local Group', 'The motion of Andromeda measured with Gaia DR4.', '/research/local-group', 'm31'],
      ['Galaxies', 'Gravitational lenses and distant JWST galaxies.', '/research/galaxies', 'lens'],
      ['Tools', 'CAMB Next and the package of each analysis.', '/code', 'cmb'],
    ],
    campaigns: 'Research campaigns',
    campaignsLead: 'Each campaign is an analysis with a stated question, published code and a package to download.',
    allCampaigns: 'All campaigns',
    featured: 'Result',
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
  return (
    <figure className={styles.figure} data-reveal style={{'--i': 2} as React.CSSProperties}>
      <figcaption>{t.figure}</figcaption>
      <div className={styles.dots} data-reveal="fade" aria-hidden="true">
        {Array.from({length: 100}, (_, index) => (
          <i key={index} data-on={index < Math.floor(share * 100) ? '' : index === Math.floor(share * 100) ? 'part' : undefined} style={{'--d': index} as React.CSSProperties} />
        ))}
      </div>
      <ul className={styles.legend}>
        <li><span aria-hidden="true" /><strong>{percent(share, locale)}</strong> {t.comparable}</li>
        <li><span aria-hidden="true" /><strong>{percent(1 - share, locale)}</strong> {t.smaller}</li>
      </ul>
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
      <section className={styles.hero} data-hero>
        <HeroField />
        <div className={styles.heroShade}>
          <div className={`wrap ${styles.heroInner}`}>
            <div className={styles.heroText}>
              <h1>{t.title.split(' ').map((word, index, words) => (
                <span key={index}><span className="nx-word" style={{'--w': index} as React.CSSProperties}>{word}</span>{index < words.length - 1 ? ' ' : ''}</span>
              ))}</h1>
              <p className={`${styles.introduction} nx-rise`} style={{'--w': 0} as React.CSSProperties}>{t.introduction}</p>
              <Link data-results-cta data-magnetic className={`${styles.explore} nx-rise`} style={{'--w': 1} as React.CSSProperties} href={href(locale, '/results')} prefetch={false}>
                {t.explore} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <nav className={styles.shortcuts} aria-label={t.shortcutsLabel}>
              {t.shortcuts.map(([kicker, title, path], index) => (
                <Link key={path} href={href(locale, path)} prefetch={false} className="nx-rise" style={{'--w': 3 + index} as React.CSSProperties}>
                  <span className={styles.kicker}>{kicker}</span>
                  <strong>{title} <span aria-hidden="true">→</span></strong>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>
      <p className={`wrap ${styles.credit}`}>{t.heroCredit}</p>

      <div className={styles.marquee} aria-hidden="true">
        <div className={`${styles.marqueeTrack} nx-marquee-track`}>
          {[0, 1].map(copy => (
            <ul key={copy}>
              {SOURCES.map(name => <li key={name}>{name}</li>)}
            </ul>
          ))}
        </div>
      </div>

      <section className={`wrap ${styles.about}`}>
        <p data-reveal="left">{t.about}</p>
        <dl>
          {t.facts.map(([term, value], index) => <div key={term} data-reveal style={{'--i': index} as React.CSSProperties}><dt>{term}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>

      <section className={`wrap ${styles.block}`} aria-labelledby="programmes">
        <h2 id="programmes" data-reveal>{t.programs}</h2>
        <div className={styles.tiles}>
          {t.tiles.map(([title, detail, path, image], index) => (
            <Link key={path} href={href(locale, path)} prefetch={false} className={styles.tile} data-image={image} data-tilt data-reveal style={{'--i': index} as React.CSSProperties}>
              <span className={styles.go} aria-hidden="true">→</span>
              <span className={styles.kicker}>{String(index + 1).padStart(2, '0')}</span>
              <strong>{title}</strong>
              <span>{detail}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className={`wrap ${styles.block}`} aria-labelledby="campaigns">
        <div data-reveal>
          <h2 id="campaigns">{t.campaigns}</h2>
          <p className={styles.lead}>{t.campaignsLead}</p>
        </div>
        <CampaignCards locale={locale}/>
        <p className={styles.more}>
          <Link href={href(locale, '/campaigns')} prefetch={false}>{t.allCampaigns} <span aria-hidden="true">→</span></Link>
        </p>
        <p className={styles.credit}>{pick(IMAGE_CREDITS, locale)}</p>
      </section>

      <section className={styles.feature} aria-labelledby="featured-result">
        <div className={`wrap ${styles.featureInner}`}>
          <div data-reveal>
            <p className={styles.kicker}>{t.featured}</p>
            <h2 id="featured-result"><CountPercent value={share} locale={locale} /> {t.finding}</h2>
            <p className={styles.method}>{t.method}</p>
            <a className={styles.source} href={simulations.source}>{t.sourceLabel}</a>
          </div>
          <SimulationShare locale={locale} />
        </div>
      </section>
    </div>
  );
}
