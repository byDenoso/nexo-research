import {SchoolLink} from '@/components/SchoolLink';
import {notFound} from 'next/navigation';
import {CmbSphere} from '@/components/CmbSphere';
import {DesiObservatory} from '@/components/DesiObservatory';
import {isLocale} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';
import styles from './observatory-page.module.css';

const head = {
  title: {pt: 'Observatórios', en: 'Observatories'},
  lead: {
    pt: 'Explore a distribuição de galáxias e aglomerados e o céu de micro-ondas observado pelo Planck.',
    en: 'Explore the distribution of galaxies and clusters and the microwave sky observed by Planck.',
  },
};

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '/observatorio', head.title[locale], head.lead[locale]) : {};
}

export default async function ObservatoryPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const pt = locale === 'pt';
  return <>
    <header className={styles.intro}>
      <div className="wrap">
        <h1>{head.title[locale]}</h1>
        <p>{head.lead[locale]}</p>
      </div>
    </header>
    <div className="nexo-editorial nx-home observatory-room">
      <section id="estruturas" className={`wrap ${styles.structures}`} data-observatory aria-label={pt ? 'Mapa de galáxias e aglomerados' : 'Galaxy and cluster map'}>
        <DesiObservatory locale={locale} />
        <SchoolLink locale={locale} lines={['galaxies']} title="DESI" />
      </section>
      <section id="cmb" className="wrap cmb-section" aria-labelledby="cmb-title">
        <div className="cmb-copy">
          <p className="nx-eyebrow">{pt ? 'Radiação cósmica de fundo' : 'Cosmic microwave background'}</p>
          <h2 id="cmb-title">{pt ? 'O céu de 380 mil anos depois do Big Bang' : 'The sky 380,000 years after the Big Bang'}</h2>
          <p>{pt
            ? 'Cada mancha é uma região do plasma primordial um pouco mais quente ou mais fria que a média, por algumas partes em cem mil. O tamanho típico dessas manchas, cerca de um grau, é a mesma régua acústica que o DESI mede nas galáxias bilhões de anos depois.'
            : 'Each patch is a region of the primordial plasma slightly warmer or colder than average, by a few parts in a hundred thousand. Their typical size, about one degree, is the same acoustic ruler that DESI measures in galaxies billions of years later.'}</p>
          <p className="cmb-hint">{pt ? 'Arraste para girar; setas e +/− pelo teclado.' : 'Drag to rotate; arrows and +/− on the keyboard.'}</p>
          <SchoolLink locale={locale} lines={['probes']} title="CMB" />
        </div>
        <CmbSphere locale={locale} />
      </section>

    </div>
  </>;
}
