import Link from 'next/link';
import {notFound} from 'next/navigation';
import {CatalogueMap} from '@/components/CatalogueMap';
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
        </div>
        <dl>
          <div><dt>{pt ? 'Perguntas científicas' : 'Research questions'}</dt><dd>{rows.length}</dd></div>
          <div><dt>{pt ? 'Registros públicos' : 'Public records'}</dt><dd>{results.length}</dd></div>
          <div><dt>{pt ? 'Atualizado em:' : 'Updated:'}</dt><dd><time dateTime={buildDate}>{fmtDate(buildDate, locale)}</time></dd></div>
        </dl>
      </header>
      <div className="wrap nx-catalogue-content">
        <CatalogueMap rows={rows} locale={locale} />
        <ResultsBrowser rows={rows} locale={locale} />
        <section className="catalogue-note" aria-labelledby="reproduce-title">
          <h2 id="reproduce-title">{pt ? 'Reproduza os gráficos' : 'Reproduce the figures'}</h2>
          <p>{pt ? 'Dois scripts públicos refazem gráficos deste catálogo a partir dos arquivos de dados do próprio site, com saída idêntica a cada execução.' : 'Two public scripts redraw figures of this catalogue from the site’s own data files, with identical output on every run.'}</p>
          <ul>
            <li><a className="text-link" href="https://github.com/byDenoso/nexo-research/blob/main/reproduce/bao_tracer_holdout.py">bao_tracer_holdout.py</a> · {pt ? 'energia escura ao retirar cada família de traçadores BAO' : 'dark energy when each BAO tracer family is removed'}</li>
            <li><a className="text-link" href="https://github.com/byDenoso/nexo-research/blob/main/reproduce/pantheon_sky.py">pantheon_sky.py</a> · {pt ? 'supernovas do Pantheon+ no céu e em redshift' : 'Pantheon+ supernovae on the sky and in redshift'}</li>
          </ul>
        </section>
        <p className="catalogue-note">
          {pt ? 'Cada registro conserva as condições da análise e sua etapa de verificação. Consulte os ' : 'Each record states the analysis conditions and its verification stage. See the '}
          <Link prefetch={false} className="text-link" href={href(locale, '/methods') + '#result'}>{pt ? 'estados de evidência' : 'evidence statuses'}</Link>.
        </p>
      </div>
    </div>
  );
}
