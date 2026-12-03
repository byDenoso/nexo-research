import Link from 'next/link';
import {notFound} from 'next/navigation';
import {BibtexButton} from '@/components/Bibtex';
import {ExploreCollection} from '@/components/ExploreCollection';
import {ScienceAtlas} from '@/components/ScienceAtlas';
import {DataSequence} from '@/components/EditorialFigures';
import {PageHead} from '@/components/ui';
import {BRAND_NAME} from '@/lib/brand';
import {datasetMentions, getBuildDate, getManifest, getResults} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {fmtDate, isLocale} from '@/lib/i18n';
import {SITE_URL, datasetMentionId, href, pageMeta} from '@/lib/seo';
import pantheonArchive from '../../../../data/archive/pantheon-legacy/pantheon-sky-summary.json';

const hoyt = {
  url: 'https://github.com/tjhoyt/panplus_CorrectedLowZ/blob/59ccc4bbee7764094840477f5fee7b00d44ed645/Pantheon%2BSH0ES_HoytFixLowZbiasCorr.dat',
  sha256: '9df8095e11d33541b95aebce2dfce9ddd95da970b7ed8bc403835cfce517128b',
};

const releases = [
  {name: 'DESI', url: 'https://data.desi.lbl.gov/doc/releases/', pt: 'Colaboração DESI', en: 'DESI Collaboration'},
  {name: 'DES-SN5YR', url: 'https://doi.org/10.5281/zenodo.12720778', pt: 'Programa de supernovas do Dark Energy Survey', en: 'Dark Energy Survey Supernova Program'},
  {name: 'Union3', url: 'https://github.com/rubind/union3_release', pt: 'Rubin e colaboradores · Supernova Cosmology Project', en: 'Rubin and colleagues · Supernova Cosmology Project'},
  {name: 'ACT DR6', url: 'https://act.princeton.edu/act-dr6-data-products', pt: 'Colaboração Atacama Cosmology Telescope', en: 'Atacama Cosmology Telescope Collaboration'},
  {name: 'SPT-3G', url: 'https://pole.uchicago.edu/public/Data%20Releases.html', pt: 'Colaboração South Pole Telescope', en: 'South Pole Telescope Collaboration'},
  {name: 'Planck PR4 (NPIPE)', url: 'https://portal.nersc.gov/cfs/cmb/planck2020/', pt: 'Colaboração Planck · produtos e verossimilhanças', en: 'Planck Collaboration · products and likelihoods'},
  {name: 'eROSITA eRASS1', url: 'https://erosita.mpe.mpg.de/dr1/AllSkySurveyData_dr1/Catalogues_dr1/', pt: 'Consórcio eROSITA-DE · catálogo cosmológico de aglomerados', en: 'eROSITA-DE consortium · cosmology cluster catalogue'},
  {name: 'MAST', url: 'https://archive.stsci.edu/', pt: 'Arquivo de telescópios espaciais do STScI', en: 'STScI space telescope archive'},
] as const;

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
  const visibleTests = catalogue.tests - catalogue.supplements;
  const visibleFigures = results.filter(item => item.figure).length;
  const d = D.data;
  const pt = locale === 'pt';
  const buildDate = getBuildDate();
  const day = source.latestUpdate.slice(0, 10), year = day.slice(0, 4);
  const file = `${SITE_URL}/atlas-public.json`;
  const citation = pt
    ? `${BRAND_NAME} (${year}). Catálogo público de testes cosmológicos, versão de ${fmtDate(source.latestUpdate, locale)}. ${file}`
    : `${BRAND_NAME} (${year}). Public catalogue of cosmological tests, release of ${fmtDate(source.latestUpdate, locale)}. ${file}`;
  const bibtex = `@misc{nexo${year}catalogue,
  author = {{${BRAND_NAME}}},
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
          <Link href="#atlas">{pt ? 'Estado do atlas Pantheon+' : 'Pantheon+ atlas status'} <span>↓</span></Link>
          <Link href={href(locale, '/code')}>{pt ? 'Código e reprodução' : 'Code and reproduction'} <span>→</span></Link>
        </nav>
        <section id="pantheon-provenance" aria-labelledby="pantheon-provenance-title" className="card p-6">
          <h2 id="pantheon-provenance-title" className="text-xl font-semibold">{pt ? 'Versões do Pantheon+' : 'Pantheon+ data releases'}</h2>
          <p className="mt-3">{pt
            ? 'Para inferência cosmológica com Pantheon+, a referência do NEXO é a tabela de Hoyt e colaboradores (2026), com correção do viés em baixo redshift.'
            : 'The NEXO reference for cosmological inference with Pantheon+ is the table from Hoyt and colleagues (2026), with the low-redshift bias correction.'}{' '}
            <a className="text-link" href={hoyt.url}>{pt ? 'Tabela corrigida, versão fixada' : 'Corrected table, pinned version'}</a>
          </p>
          <p className="mt-2 text-sm">SHA-256 <code className="break-all">{hoyt.sha256}</code></p>
          <p className="mt-3">{pt
            ? 'O teste de degraus em redshift usou a tabela histórica do Pantheon+ e saiu dos destaques enquanto aguarda reexecução com a versão corrigida.'
            : 'The redshift-step test used the historical Pantheon+ table and was removed from the highlights pending a rerun with the corrected release.'}
          </p>
          <p className="mt-2 text-sm">{pt ? 'SHA-256 da tabela histórica' : 'Historical table SHA-256'} <code className="break-all">{pantheonArchive.sha256}</code></p>
        </section>
        <section id="atlas" className="card scroll-mt-24 p-6" aria-labelledby="pantheon-atlas-title">
          <div id="pantheon-volume" className="scroll-mt-24">
            <h2 id="pantheon-atlas-title" className="text-xl font-semibold">{pt ? 'Atlas Pantheon+ temporariamente indisponível' : 'Pantheon+ atlas temporarily unavailable'}</h2>
            <p className="mt-3">{pt
              ? 'O mapa celeste, a distribuição de redshift e o volume 3D foram retirados enquanto aguardam reconstrução e verificação com a tabela corrigida de Hoyt e colaboradores.'
              : 'The sky map, redshift distribution and 3D volume are offline pending reconstruction and verification with the corrected table by Hoyt and colleagues.'}</p>
            <p className="mt-2"><Link className="text-link" href="#pantheon-provenance">{pt ? 'Consultar proveniência das tabelas' : 'Read the data provenance'}</Link></p>
          </div>
        </section>
        <ScienceAtlas locale={locale} />
        <DataSequence locale={locale} />
        <section className="source-access-section motion-reveal" aria-labelledby="public-sources">
          <div><p className="kicker">{locale === 'pt' ? 'Arquivos científicos' : 'Scientific archives'}</p><h2 id="public-sources">{locale === 'pt' ? 'Fontes de dados e software' : 'Data sources and software'}</h2><p>{locale === 'pt' ? 'Os links dão acesso aos arquivos das colaborações e ao código público do NEXO. Consulte as fontes dos registros para conhecer as versões documentadas.' : 'These links provide access to collaboration archives and NEXO public code. See the record sources for the documented releases.'}</p></div>
          <ul>
            {releases.map(release => (
              <li key={release.name}><a href={release.url} target="_blank" rel="noopener noreferrer">{release.name} · {release[locale]} ↗</a></li>
            ))}
            <li><Link href="#pantheon-provenance">{pt ? 'Pantheon+ · versões e proveniência' : 'Pantheon+ · releases and provenance'}</Link></li>
            <li><Link href={href(locale, '/code')}>{BRAND_NAME} · {pt ? 'Validador e código do site' : 'Validator and site source'}</Link></li>
          </ul>
        </section>
        <section aria-labelledby="snap" className="card motion-reveal p-6">
          <h2 id="snap" className="text-xl font-semibold">{pt ? 'Catálogo público e suas fontes' : 'Public catalogue and its sources'}</h2>
          <p className="mt-3">{pt ? `${catalogue.tests} registros públicos: ${visibleTests} no catálogo de testes e ${catalogue.supplements} resumos editoriais de fontes públicas.` : `${catalogue.tests} public records: ${visibleTests} in the test catalogue and ${catalogue.supplements} editorial summaries of public sources.`}</p>
          <p className="mt-2 text-sm text-muted">{pt ? 'Página gerada em:' : 'Page generated:'} <time dateTime={buildDate}>{fmtDate(buildDate, locale)}</time></p>
          <h3 className="mt-4 font-semibold">{pt ? 'Catálogo de testes' : 'Test catalogue'}</h3>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-1 text-sm sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-y-2 [&_dd]:mb-3 sm:[&_dd]:mb-0">
            <dt className="text-muted">{pt ? 'Fonte' : 'Source'}</dt><dd className="font-mono">{pt ? 'Catálogo público' : 'Public catalogue'}</dd>
            <dt className="text-muted">{tr(d.tests, locale)}</dt><dd className="font-mono">{visibleTests}</dd>
            <dt className="text-muted">{tr(d.visuals, locale)}</dt><dd className="font-mono">{visibleFigures}</dd>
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
