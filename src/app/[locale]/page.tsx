import Link from 'next/link';
import {ExpansionBookmark} from '@/components/ExpansionBookmark';
import {notFound} from 'next/navigation';
import {isLocale, type Locale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';
import styles from './research-home.module.css';

const simulations = {total: 10_000, comparable: 6_480, source: 'https://doi.org/10.5281/zenodo.23934478'} as const;
const share = simulations.comparable / simulations.total;

function percent(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {style: 'percent', maximumFractionDigits: 1}).format(value);
}

const copy = {
  pt: {
    title: 'Energia escura e expansão do Universo',
    introduction: 'O NEXO investiga como o Universo se expande e quanto essa resposta depende da calibração das observações.',
    featured: 'Resultado em destaque',
    finding: 'das simulações sem degrau igualaram ou superaram o sinal observado nas supernovas',
    method: 'No Pantheon+, procuramos uma mudança abrupta no brilho padronizado em 62 cortes de redshift. Flutuações estatísticas produziram sinais tão fortes quanto o dos dados em 6.480 das 10.000 simulações.',
    sourceLabel: 'Dados e figuras no Zenodo',
    figure: 'Simulações sem degrau de calibração',
    comparable: 'Sinal igual ou maior que nos dados',
    smaller: 'Sinal menor que nos dados',
    links: [
      ['Pesquisa', 'Energia escura e H₀', '/research/expansion'],
      ['Observatórios', 'Explore o mapa 3D de galáxias e aglomerados', '/observatorio#estruturas'],
      ['Autor', 'Dener Pereira', '/autor'],
    ],
  },
  en: {
    title: 'Dark energy and the expansion of the Universe',
    introduction: 'NEXO studies how the Universe expands and how much the answer depends on the calibration of observations.',
    featured: 'Featured result',
    finding: 'of simulations without a step matched or exceeded the signal seen in the supernova data',
    method: 'In Pantheon+, we searched for an abrupt change in standardised brightness at 62 redshift cuts. Statistical fluctuations produced a signal at least as strong as the one in the data in 6,480 out of 10,000 simulations.',
    sourceLabel: 'Data and figures on Zenodo',
    figure: 'Simulations without a calibration step',
    comparable: 'Signal equal to or above the data',
    smaller: 'Signal below the data',
    links: [
      ['Research', 'Dark energy and H₀', '/research/expansion'],
      ['Observatories', 'Explore the 3D map of galaxies and clusters', '/observatorio#estruturas'],
      ['Author', 'Dener Pereira', '/autor'],
    ],
  },
} as const;

function SimulationShare({locale}: {locale: Locale}) {
  const t = copy[locale];

  return (
    <figure className={styles.figure}>
      <figcaption>{t.figure}</figcaption>
      <div className={styles.track} aria-hidden="true">
        <span style={{inlineSize: share * 100 + '%'}} />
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
      <div className="wrap">
        <h1>{t.title}</h1>
        <p className={styles.introduction}>{t.introduction}</p>
        <Link data-results-cta className={styles.explore} href={href(locale, '/results')} prefetch={false}>
          {locale === 'pt' ? 'Explorar resultados' : 'Explore results'} <span aria-hidden="true">→</span>
        </Link>
        <section className={styles.feature} aria-labelledby="featured-result">
          <div>
            <p className={styles.kicker}>{t.featured}</p>
            <h2 id="featured-result"><strong>{percent(share, locale)}</strong> {t.finding}</h2>
            <p className={styles.method}>{t.method}</p>
            <a className={styles.source} href={simulations.source}>{t.sourceLabel}</a>
          </div>
          <SimulationShare locale={locale} />
        </section>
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
