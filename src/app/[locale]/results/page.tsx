import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ResultsBrowser} from '@/components/ResultsBrowser';
import {getResults, getManifest} from '@/lib/data';
import {pathSlug} from '@/lib/families';
import {getCatalogueIndex} from '@/lib/catalogue-index';
import {D, tr} from '@/lib/dict';
import {fmtDate, isLocale} from '@/lib/i18n';
import {toFamilyRows} from '@/lib/rows';
import {href, pageMeta} from '@/lib/seo';

const checks = [
  {id: 'T-e24e3635d606', pt: 'O que a troca do alto ℓ do Planck muda no ajuste?', en: 'What changes when high-ℓ Planck data are replaced?'},
  {id: 'T-0e94e9e2951b', pt: 'A tendência do eROSITA enfraquece sem a faixa mais distante', en: 'The eROSITA trend weakens without the most distant bin'},
  {id: 'T-979f49b40eea', pt: 'Os resumos examinados não sustentam uma causa comum para as anomalias de matéria escura', en: 'The summaries examined do not support a common cause for dark-matter anomalies'},
];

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
  const rows = toFamilyRows(getCatalogueIndex(results), locale);
  const latest = getManifest().catalogue.latestUpdate;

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
          <div><dt>{pt ? 'Registro mais recente' : 'Latest record'}</dt><dd><time dateTime={latest}>{fmtDate(latest, locale)}</time></dd></div>
        </dl>
      </header>
      <div className="wrap nx-catalogue-content">
        <ResultsBrowser rows={rows} locale={locale} />
        <section aria-labelledby="catalogue-checks">
          <h2 id="catalogue-checks" className="nx-index-title">{pt ? 'Três verificações para interpretar os sinais' : 'Three checks for interpreting the signals'}</h2>
          <ul>
            {checks.flatMap(check => {
              const record = results.find(item => item.id === check.id);
              return record ? [<li key={check.id}><Link className="text-link" prefetch={false} href={href(locale, '/results/' + pathSlug(record, locale))}>{check[locale]}</Link></li>] : [];
            })}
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
