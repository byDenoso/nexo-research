import '@/app/documents.css';
import {StandaloneOnly} from '@/components/ReadingFlow';
import {AstroWeek} from '@/components/AstroWeek';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ResultsBrowser} from '@/components/ResultsBrowser';
import {getResults, getManifest, getUpdates, getBuildDate, getPublications} from '@/lib/data';
import {byLatest, getFamilies} from '@/lib/families';
import {D, tr} from '@/lib/dict';
import {fmtDate, isLocale} from '@/lib/i18n';
import {toFamilyRows, resources} from '@/lib/rows';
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
  const validated = results.filter(r=>r.status==='VALIDATED').length;
  const rows = toFamilyRows(byLatest(getFamilies(results)), locale);
  const {generatedFrom, catalogue} = getManifest();
  const news = getUpdates()[0];
  const buildDate = getBuildDate();

  return (
    <div className="nexo-editorial nx-catalogue">
      <header className="wrap nx-catalogue-head">
        <div>
          <p className="nx-eyebrow">{pt ? 'Astrofísica e cosmologia' : 'Astrophysics and cosmology'}</p>
          <h1>{tr(D.results.title, locale)}</h1>
          <p>{tr(D.results.lead, locale)}</p>
        </div>
        <dl>
          <div><dt>{pt ? 'Perguntas científicas' : 'Research questions'}</dt><dd>{rows.length}</dd></div>
          <div><dt>{pt ? 'Registros públicos' : 'Public records'}</dt><dd>{results.length}</dd></div>
          <div><dt>{pt ? 'Versão do site' : 'Site build'}</dt><dd><time dateTime={buildDate}>{fmtDate(buildDate, locale)}</time></dd></div>
        </dl>
      </header>
      <div className="wrap nx-catalogue-content">
        <details className="evidence-key">
          <summary>{pt?'Como ler as evidências':'How to read the evidence'}</summary>
          <p>{pt?'Cada registro descreve um teste. Uma pergunta pode reunir vários testes. A validação exige reprodução e revisão segundo os critérios do projeto.':'Each record describes one test. A question can group several tests. Validation requires reproduction and review under the project criteria.'}</p>
          <p>{pt?'Registros com o estado “Validado”':'Records marked “Validated”'} <strong>{validated} / {results.length}</strong> · <Link className="text-link" prefetch={false} href={href(locale,'/methods')+'#result'}>{pt?'Conhecer os critérios':'Read the criteria'}</Link></p>
        </details>
        <ResultsBrowser highlights={<StandaloneOnly><AstroWeek locale={locale} compact/></StandaloneOnly>} resources={resources(getPublications())} rows={rows} locale={locale} />
        <section className="catalogue-note" aria-labelledby="reproduce-title">
          <p>{pt ? 'Última análise do catálogo' : 'Latest catalogue analysis'} · {fmtDate(catalogue.latestUpdate,locale)}</p>
          <p>{pt ? 'Versão da base original' : 'Original data release'} · <time dateTime={generatedFrom.latestUpdate}>{fmtDate(generatedFrom.latestUpdate,locale)}</time>
            {news && <> · <Link href={href(locale,'/updates')} className="text-link">{pt ? 'Última notícia' : 'Latest news'} · {fmtDate(news.date, locale)}</Link></>}</p>
          <h2 id="reproduce-title">{pt ? 'Reproduza os gráficos' : 'Reproduce the figures'}</h2>
          <p><Link href={href(locale,'/data')+'#snap'} className="text-link">{pt?'Fichas, código e índice de reprodução':'Records, code and reproducibility index'}</Link></p>
          <ul>
            <li><a className="text-link" href="https://github.com/byDenoso/nexo-research/blob/main/reproduce/bao_tracer_holdout.py">bao_tracer_holdout.py</a> · {pt ? 'energia escura ao retirar cada família de traçadores BAO' : 'dark energy when each BAO tracer family is removed'}</li>
            <li><a className="text-link" href="https://github.com/byDenoso/nexo-research/blob/main/reproduce/pantheon_sky.py">pantheon_sky.py</a> · {pt ? 'supernovas do Pantheon+ no céu e em redshift' : 'Pantheon+ supernovae on the sky and in redshift'}</li>
          </ul>
        </section>
        <p className="catalogue-note">
          <Link prefetch={false} className="text-link" href={href(locale, '/methods') + '#result'}>{pt ? 'Estados de evidência' : 'Evidence statuses'}</Link>.
        </p>
      </div>
    </div>
  );
}
