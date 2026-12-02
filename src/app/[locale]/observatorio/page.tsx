import {notFound} from 'next/navigation';
import {CmbSphere} from '@/components/CmbSphere';
import {PageHead} from '@/components/ui';
import {isLocale} from '@/lib/i18n';
import {pageMeta} from '@/lib/seo';

const head = {
  title: {pt: 'Observatórios', en: 'Observatories'},
  lead: {
    pt: 'Explore o céu de micro-ondas observado pelo satélite Planck.',
    en: 'Explore the microwave sky observed by the Planck satellite.',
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
    <PageHead kicker={pt ? 'Instituto' : 'Institute'} title={head.title[locale]} lead={head.lead[locale]} />
    <div className="nexo-editorial nx-home observatory-room">
      <section id="cmb" className="wrap cmb-section" aria-labelledby="cmb-title">
        <div className="cmb-copy">
          <p className="nx-eyebrow">{pt ? 'Radiação cósmica de fundo' : 'Cosmic microwave background'}</p>
          <h2 id="cmb-title">{pt ? 'O céu de 380 mil anos depois do Big Bang' : 'The sky 380,000 years after the Big Bang'}</h2>
          <p>{pt
            ? 'Cada mancha é uma região do plasma primordial um pouco mais quente ou mais fria que a média, por algumas partes em cem mil. O tamanho típico dessas manchas, cerca de um grau, é a mesma régua acústica que o DESI mede nas galáxias bilhões de anos depois.'
            : 'Each patch is a region of the primordial plasma slightly warmer or colder than average, by a few parts in a hundred thousand. Their typical size, about one degree, is the same acoustic ruler that DESI measures in galaxies billions of years later.'}</p>
          <p className="cmb-hint">{pt ? 'Arraste para girar; setas e +/− pelo teclado.' : 'Drag to rotate; arrows and +/− on the keyboard.'}</p>
        </div>
        <CmbSphere locale={locale} />
      </section>

    </div>
  </>;
}
