import Link from 'next/link';
import {notFound} from 'next/navigation';
import {MethodsSequence} from '@/components/EditorialFigures';
import {MethodJourney} from '@/components/MethodJourney';
import {PageHead} from '@/components/ui';
import {D, tr} from '@/lib/dict';
import {isLocale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return pageMeta(locale, '/methods', tr(D.methods.title, locale), tr(D.methods.lead, locale));
}

export default async function MethodsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const Content = locale === 'pt' ? (await import('@/content/methods.pt.mdx')).default : (await import('@/content/methods.en.mdx')).default;
  const contents = tr(D.methods.contents, locale);
  return (
    <>
      <PageHead kicker={tr(D.nav.methods, locale)} title={tr(D.methods.title, locale)} lead={tr(D.methods.lead, locale)} />
      <div className="wrap page-body"><MethodJourney locale={locale} /><MethodsSequence locale={locale} /></div>
      <section className="wrap page-body source-access-section" id="selecao-desi" aria-labelledby="selecao-desi-heading">
        <div>
          <p className="kicker">DESI DR1</p>
          <h2 id="selecao-desi-heading">{locale === 'pt' ? 'Como ler o mapa tridimensional' : 'How to read the three-dimensional map'}</h2>
          <p>{locale === 'pt'
            ? 'A área observada e os critérios de seleção do levantamento afetam onde há pontos no mapa. Antes de associar uma concentração a uma estrutura física, compare-a com a cobertura do céu e com a faixa de redshift usada.'
            : 'The observed area and survey selection criteria affect where points appear on the map. Before associating a concentration with a physical structure, compare it with the sky coverage and the selected redshift range.'}</p>
          <Link className="text-link" href={href(locale, '/observatorio#estruturas')}>{locale === 'pt' ? 'Abrir o mapa de galáxias e aglomerados' : 'Open the galaxy and cluster map'}</Link>
        </div>
      </section>
      <div className="wrap page-body methods-layout">
        <nav className="card methods-index" aria-labelledby="methods-index-title">
          <p className="kicker" id="methods-index-title">{contents}</p>
          <ol role="list">
            {D.how.steps.map(step => <li key={step.k}><a href={`#${step.k}`}>{tr(step.n, locale)}</a></li>)}
            <li><a href="#repro">{tr(D.lines.items.reproducibility.n, locale)}</a></li>
          </ol>
        </nav>
        <article className="prose-nx methods-article"><Content /></article>
      </div>
    </>
  );
}
