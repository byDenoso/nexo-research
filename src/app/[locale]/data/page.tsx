import '@/app/documents.css';
import {weekDates,weekFile,weekTable} from '@/lib/astro-week';
import {Arrow} from '@/components/Arrow';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {BibtexButton} from '@/components/Bibtex';
import {ExploreCollection} from '@/components/ExploreCollection';
import {PantheonPlate} from '@/components/PantheonPlate';
import {ScienceAtlas} from '@/components/ScienceAtlas';
import {DataSequence} from '@/components/EditorialFigures';
import {PageHead} from '@/components/ui';
import {datasetMentions, getBuildDate, getManifest, getResults, recordProvenance} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {fmtDate, isLocale, pick} from '@/lib/i18n';
import {SITE_URL, datasetMentionId, href, pageMeta} from '@/lib/seo';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return pageMeta(locale, '/data', tr(D.data.title, locale), tr(D.data.lead, locale));
}

export default async function DataPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const {generatedFrom: source, catalogue} = getManifest();
  const results = getResults();
  const mentions = datasetMentions(results);
  const linked = results.filter(r => {
    const {code, bundle} = recordProvenance(r);
    return code.length || bundle;
  });
  const d = D.data;
  const pt = locale === 'pt';
  const buildDate = getBuildDate();
  const day = source.latestUpdate.slice(0, 10), year = day.slice(0, 4);
  const file = `${SITE_URL}/atlas-public.json`;
  const citation = pt
    ? `NEXO Research Institute (${year}). Catálogo público de testes cosmológicos, versão de ${fmtDate(source.latestUpdate, locale)}. ${file}`
    : `NEXO Research Institute (${year}). Public catalogue of cosmological tests, release of ${fmtDate(source.latestUpdate, locale)}. ${file}`;
  const bibtex = `@misc{nexo${year}catalogue,
  author = {{NEXO Research Institute}},
  title = {Public catalogue of cosmological tests},
  year = {${year}},
  note = {Catalogue release of ${day}},
  howpublished = {\\url{${file}}}
}`;
  return (
    <>
      <PageHead kicker={tr(D.nav.data, locale)} title={pt ? 'Dados e métodos' : 'Data & Methods'} lead={tr(d.lead, locale)} />
      <div className="wrap mt-12 grid gap-10">
        <nav className="resource-routes" aria-label={pt ? 'Recursos técnicos' : 'Technical resources'}>
          <Link href={href(locale, '/methods')}>{pt ? 'Método de validação' : 'Validation method'} <span>→</span></Link>
          <Link href="#atlas">{pt ? 'Atlas de observáveis' : 'Observable atlas'} <span>↓</span></Link>
          <Link href={href(locale, '/code')}>{pt ? 'Código e reprodução' : 'Code and reproduction'} <span>→</span></Link>
        </nav>
        <section id="astrophysics" className="source-access-section" aria-labelledby="astro-archive">
          <div>
            <p className="kicker">{weekDates[locale]}</p>
            <h2 id="astro-archive">{pt?'Campanhas de astrofísica':'Astrophysics campaigns'}</h2>
            <p>{pt
              ? 'TNOs, sistemas quádruplos, gigantes com poeira e fontes compactas do JWST.'
              : 'TNOs, quadruple systems, dusty giants and compact JWST sources.'}</p>
          </div>
          <ul>
            <li><a className="gap-2" href={weekTable} download>{pt?'Baixar a tabela de contagens':'Download the count table'} (CSV) <span aria-hidden="true">↓</span></a></li>
            <li><a className="gap-2" href={weekFile} download>{pt?'Baixar as amostras e definições':'Download samples and definitions'} (JSON) <span aria-hidden="true">↓</span></a></li>
            <li><Link className="gap-2" href={href(locale,'#week')}>{pt?'Ver os quatro resultados':'View all four findings'} <Arrow/></Link></li>
          </ul>
        </section>
        <section className="source-access-section" aria-labelledby="measurements">
          <div><p className="kicker">{weekDates[locale]}</p><h2 id="measurements">{pt?'Séries temporais e espectroscopia':'Time series and spectroscopy'}</h2>
          <p>Swift/BAT × Fermi/GBM · OGLE · LAMOST · TESS × Gaia DR3 NSS</p></div>
          <ul>
            <li><a className="gap-2" href="/observations-2026-12-25.json" download>{pt?'Medidas e intervalos':'Measurements and intervals'} (JSON) ↓</a></li>
            <li><Link className="gap-2" href={href(locale,'#latest')}>{pt?'Resultados recentes':'Recent results'} <Arrow/></Link></li>
          </ul>
        </section>
        <ScienceAtlas locale={locale} />
        <section id="pantheon-volume" className="pantheon-archive" aria-label={pt ? 'Atlas tridimensional Pantheon+' : 'Pantheon+ three-dimensional atlas'}>
          <PantheonPlate locale={locale} />
        </section>
        <DataSequence locale={locale} />
        <section className="source-access-section motion-reveal" aria-labelledby="public-sources">
          <div><p className="kicker">{locale === 'pt' ? 'Arquivos científicos' : 'Scientific archives'}</p><h2 id="public-sources">{locale === 'pt' ? 'Fontes de dados e software' : 'Data sources and software'}</h2><p>{locale === 'pt' ? 'Os links dão acesso aos arquivos das colaborações e ao código público do NEXO. Consulte as fontes dos registros para conhecer as versões documentadas.' : 'These links provide access to collaboration archives and NEXO public code. See the record sources for the documented releases.'}</p></div>
          <ul>
            <li><a href="https://data.desi.lbl.gov/doc/releases/" target="_blank" rel="noopener noreferrer">DESI · {locale === 'pt' ? 'Dados e documentação' : 'Data and documentation'} <Arrow out /></a></li>
            <li><a href="https://github.com/PantheonPlusSH0ES/DataRelease" target="_blank" rel="noopener noreferrer">Pantheon+ · {locale === 'pt' ? 'Dados publicados' : 'Public data release'} <Arrow out /></a></li>
            <li><a href="https://archive.stsci.edu/" target="_blank" rel="noopener noreferrer">MAST · {locale === 'pt' ? 'Arquivo espacial' : 'Space telescope archive'} <Arrow out /></a></li>
            <li><Link href={href(locale, '/code')}>NEXO Research Institute · {locale === 'pt' ? 'Validador e código do site' : 'Validator and site source'}</Link></li>
          </ul>
        </section>
        <section aria-labelledby="snap" className="card motion-reveal p-6">
          <h2 id="snap" className="text-xl font-semibold">{pt ? 'Catálogo público e suas fontes' : 'Public catalogue and its sources'}</h2>
          <p className="mt-3">{pt ? `${catalogue.tests} registros públicos: ${source.tests} no catálogo de testes e ${catalogue.supplements} resumos editoriais de fontes públicas.` : `${catalogue.tests} public records: ${source.tests} in the test catalogue and ${catalogue.supplements} editorial summaries of public sources.`}</p>
          <p className="mt-2 text-sm text-muted">{pt ? 'Versão do site' : 'Site build'} · <time dateTime={buildDate}>{fmtDate(buildDate, locale)}</time></p>
          <h3 className="mt-4 font-semibold">{pt ? 'Índice de reprodução' : 'Reproducibility index'}</h3>
          <p className="mt-2 text-sm">{pt
            ? 'O índice traz um link e um SHA-256 por ficha. Distingue código, pacotes, referências e datas. Um campo vazio indica que a fonte não fornece essa informação.'
            : 'The index includes a link and a SHA-256 checksum per record. It separates code, packages, references and dates. Empty fields indicate missing source information.'}</p>
          <p className="mt-3"><a className="text-link" href="/records/index.json" download>{pt ? 'Baixar índice' : 'Download index'} · {results.length} {pt ? 'fichas' : 'records'} (JSON)</a></p>
          <details className="mt-3">
            <summary>{pt ? 'Fichas com código ou pacote vinculado' : 'Records with linked code or packages'} · {linked.length}</summary>
            <ul className="mt-2 grid gap-3" role="list">{linked.map(r=><li key={r.id}>
              <Link className="text-link" prefetch={false} href={href(locale, '/results/' + r.slugs[locale])}>{pick(r.question,locale)}</Link>
            </li>)}</ul>
          </details>
          <h3 className="mt-4 font-semibold">{pt ? 'Catálogo de testes' : 'Test catalogue'}</h3>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-1 text-sm sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-y-2 [&_dd]:mb-3 sm:[&_dd]:mb-0">
            <dt className="text-muted">{pt ? 'Fonte' : 'Source'}</dt><dd className="font-mono">{pt ? 'Catálogo público' : 'Public catalogue'}</dd>
            <dt className="text-muted">{pt ? 'Versão da base' : 'Data release'}</dt><dd className="font-mono">{fmtDate(source.latestUpdate,locale)}</dd>
            <dt className="text-muted">{tr(d.tests, locale)}</dt><dd className="font-mono">{source.tests}</dd>
            <dt className="text-muted">{tr(d.visuals, locale)}</dt><dd className="font-mono">{source.visuals}</dd>
            <dt className="text-muted">{pt ? 'Formato' : 'Format'}</dt><dd className="font-mono">JSON</dd>
          </dl>
          <p className="mt-4"><a className="text-link" href="/atlas-public.json" download>{pt ? 'Baixar catálogo público (JSON)' : 'Download public catalogue (JSON)'}</a></p>
          <h3 className="mt-4 font-semibold">{pt ? 'Resumos editoriais adicionais' : 'Additional editorial summaries'}</h3>
          <p className="mt-2 text-sm">{pt ? 'Esses registros sintetizam resultados de pacotes públicos, apresentados com as condições da análise e seu estado científico.' : 'These records summarise results from public packages with their analysis conditions and scientific status.'}</p>
          <p className="mt-3"><a className="text-link" href="/public-test-summaries.json" download>{pt ? 'Baixar resumos adicionais (JSON)' : 'Download additional summaries (JSON)'}</a></p>
          <p className="mt-4 text-sm text-muted">{tr(d.private, locale)}</p>
        </section>
        <section id="cite" aria-labelledby="cite-h" className="card p-6 inst-cite">
          <h2 id="cite-h" className="text-xl font-semibold">{pt ? 'Como citar' : 'How to cite'}</h2>
          <p className="mt-3">{pt ? 'Para citar o catálogo, use a referência abaixo. Para um resumo editorial adicional, cite a fonte pública indicada no registro. Para citar um resultado específico, acrescente o link do registro.' : 'To cite the catalogue, use the reference below. For an additional editorial summary, cite its stated public source. To cite one result, add its record link.'}</p>
          <p className="inst-citation">{citation}</p>
          <BibtexButton bibtex={bibtex} label={tr(D.pubs.bibtex, locale)} done={tr(D.pubs.copied, locale)} />
        </section>
        <section aria-labelledby="mentioned">
          <h2 id="mentioned" className="motion-reveal text-xl font-semibold">{tr(d.mentioned, locale)}</h2>
          <ExploreCollection locale={locale} label={pt?'Encontrar conjunto de dados':'Find a dataset'}>
          <table className="card mt-4 w-full text-left text-sm">
            <caption className="sr-only">{tr(d.mentioned, locale)}</caption>
            <thead><tr className="border-b border-line"><th scope="col" className="p-3 font-medium">{pt ? 'Conjunto de dados' : 'Dataset'}</th><th scope="col" className="p-3 font-medium">{tr(d.count, locale)}</th></tr></thead>
            <tbody>{mentions.map(entry => (
              <tr key={entry.name} id={datasetMentionId(entry.name)} tabIndex={-1} className="data-mention border-t border-line" data-explore-item>
                <th scope="row" className="p-3 font-normal"><span className="data-mention-name">{entry.name}</span></th>
                <td className="p-3 font-mono">{entry.count}</td>
              </tr>
            ))}</tbody>
          </table>
          </ExploreCollection>
          <p className="mt-3 text-sm text-muted">{tr(d.note, locale)}</p>
        </section>
      </div>
    </>
  );
}
