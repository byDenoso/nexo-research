import Link from 'next/link';
import {notFound} from 'next/navigation';
import {OpenResults} from '@/components/OpenResults';
import {isLocale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';

type Props = {params: Promise<{locale: string}>};
export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '/resultados-abertos', locale === 'pt' ? 'Resultados abertos' : 'Open results', locale === 'pt' ? 'Explore os efeitos da calibração das supernovas nos ajustes cosmológicos.' : 'Explore supernova calibration effects on cosmological fits.') : {};
}
export default async function OpenResultsPage({params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const pt = locale === 'pt';
  return <article className="wrap institute-page open-results"><header><Link className="institute-kicker" href={href(locale, '/research/expansion')}>{pt ? 'Energia escura e H₀' : 'Dark energy and H₀'}</Link>
    <h1>{pt ? 'Resultados abertos' : 'Open results'}</h1>
    <p className="institute-intro">{pt ? 'Quanto muda a cosmologia quando ajustamos a calibração das supernovas?' : 'How much does cosmology change when we adjust supernova calibration?'}</p>
    <p className="research-dateline">{pt ? 'Análise preliminar do NEXO' : 'Preliminary NEXO analysis'} · <time dateTime="2026-12-01">{pt ? '1 de dezembro de 2026' : '1 December 2026'}</time></p></header>
    <OpenResults locale={locale}/>
    <p><Link href={href(locale, '/results')}>{pt ? 'Consultar o catálogo completo de resultados' : 'Browse the complete results catalogue'}</Link></p>
  </article>;
}
