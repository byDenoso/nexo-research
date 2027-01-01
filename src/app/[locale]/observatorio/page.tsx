import '@/app/documents.css';
import {SchoolLink} from '@/components/SchoolLink';
import {notFound} from 'next/navigation';
import {LocalUniverse} from '@/components/LocalUniverse';
import {MicrowaveField} from '@/components/MicrowaveField';
import {MicrowaveSpectra} from '@/components/MicrowaveSpectra';
import {CmbSphere} from '@/components/CmbSphere';
import {DesiObservatory} from '@/components/DesiObservatory';
import {isLocale} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';
import styles from './observatory-page.module.css';

const head = {
  title: {pt: 'Observatórios', en: 'Observatories'},
  lead: {
    pt: 'Explore galáxias e aglomerados em 3D. Compare mapas e espectros do céu de micro-ondas com Planck, ACT e SPT.',
    en: 'Explore galaxies and clusters in 3D. Compare microwave sky maps and spectra from Planck, ACT and SPT.',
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
    <link rel="preload" as="image" href="/imagery/responsive/frame-light-512.webp"
      media="(max-width: 32rem) and (prefers-color-scheme: light)" fetchPriority="high"/>
    <header className={styles.intro}>
      <div className="wrap">
        <h1>{head.title[locale]}</h1>
        <p>{pt?'Encontre galáxias em azul e aglomerados em laranja. Gire o mapa em 3D ou explore a projeção em 2D.':'Find galaxies in blue and clusters in orange. Rotate the 3D map or explore the 2D projection.'}</p>
        <nav className={styles.index} aria-label={pt?'Escolher observação':'Choose observation'}>
          <a href="#estruturas">{pt?'Galáxias':'Galaxies'}</a>
          <a href="#cmb">Planck</a>
          <a href="#campo-cmb">{pt?'Mapas':'Maps'}</a>
          <a href="#espectros">{pt?'Espectros':'Spectra'}</a>
          <a href="#grupo-local">{pt?'Grupo Local':'Local Group'}</a>
        </nav>
      </div>
    </header>
    <div className="nexo-editorial nx-home observatory-room">
      <section id="estruturas" className={`wrap ${styles.structures}`} data-observatory aria-label={pt ? 'Mapa de galáxias e aglomerados' : 'Galaxy and cluster map'}>
        <DesiObservatory locale={locale} />
        <SchoolLink locale={locale} lab="estruturas" />
      </section>
      <section id="cmb" className="wrap cmb-section" aria-labelledby="cmb-title">
        <div className="cmb-copy">
          <p className="nx-eyebrow">{pt ? 'Radiação cósmica de fundo' : 'Cosmic microwave background'}</p>
          <h2 id="cmb-title">{pt ? 'O céu de 380 mil anos depois do Big Bang' : 'The sky 380,000 years after the Big Bang'}</h2>
          <p>{pt
            ? 'Cada mancha é uma região do plasma primordial um pouco mais quente ou mais fria que a média, por algumas partes em cem mil. O tamanho típico dessas manchas, cerca de um grau, é a mesma régua acústica que o DESI mede nas galáxias bilhões de anos depois.'
            : 'Each patch is a region of the primordial plasma slightly warmer or colder than average, by a few parts in a hundred thousand. Their typical size, about one degree, is the same acoustic ruler that DESI measures in galaxies billions of years later.'}</p>
          <p className="cmb-hint">{pt ? 'Arraste para girar; setas e +/− pelo teclado.' : 'Drag to rotate; arrows and +/− on the keyboard.'}</p>
          <a className="text-link" href="#campo-cmb">{pt?'Comparar Planck, ACT e SPT':'Compare Planck, ACT and SPT'} ↓</a>
          <SchoolLink locale={locale} lab="cmb" />
        </div>
        <CmbSphere locale={locale} />
      </section>
      <div className={'wrap '+styles.atlas}>
        <MicrowaveField locale={locale}/>
        <MicrowaveSpectra locale={locale}/>
        <LocalUniverse locale={locale}/>
      </div>

    </div>
  </>;
}
