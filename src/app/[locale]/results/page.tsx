import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ResultsBrowser} from '@/components/ResultsBrowser';
import {getResults, getBuildDate} from '@/lib/data';
import {byLatest, getFamilies} from '@/lib/families';
import {D, tr} from '@/lib/dict';
import {fmtDate, isLocale} from '@/lib/i18n';
import {toFamilyRows} from '@/lib/rows';
import {href, pageMeta} from '@/lib/seo';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return pageMeta(locale, '/results', tr(D.results.title, locale), tr(D.results.lead, locale));
}

export default async function ResultsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const pt = locale === 'pt';
  const results = getResults();
  const rows = toFamilyRows(byLatest(getFamilies(results)), locale);
  const buildDate = getBuildDate();

  return (
    <div className="nexo-editorial nx-catalogue">
      <header className="wrap nx-catalogue-head">
        <div>
          <p className="nx-eyebrow">{pt ? 'Testes e análises' : 'Tests and analyses'}</p>
          <h1>{pt ? 'Catálogo de resultados' : 'Results catalogue'}</h1>
          <p>{pt ? 'Os resultados estão agrupados por pergunta científica, com os dados, as condições de cada análise e o estado da evidência.' : 'Results are grouped by research question, with the data, analysis conditions and evidence status.'}</p>
        <Link className="text-link" href={href(locale, '/resultados-abertos')}>{pt ? 'Resultados abertos · gráficos interativos' : 'Open results · interactive charts'}</Link>
        </div>
        <dl>
          <div><dt>{pt ? 'Perguntas científicas' : 'Research questions'}</dt><dd>{rows.length}</dd></div>
          <div><dt>{pt ? 'Registros públicos' : 'Public records'}</dt><dd>{results.length}</dd></div>
          <div><dt>{pt ? 'Atualizado em:' : 'Updated:'}</dt><dd><time dateTime={buildDate}>{fmtDate(buildDate, locale)}</time></dd></div>
        </dl>
      </header>
      <div className="wrap nx-catalogue-content">
        <ResultsBrowser rows={rows} locale={locale} />
        <p className="catalogue-note">
          {pt ? 'Cada registro conserva as condições da análise e sua etapa de verificação. Consulte os ' : 'Each record states the analysis conditions and its verification stage. See the '}
          <Link prefetch={false} className="text-link" href={href(locale, '/methods') + '#result'}>{pt ? 'estados de evidência' : 'evidence statuses'}</Link>.
        </p>
      </div>
    </div>
  );
}
