import {runLabel} from '@/lib/run-label';
import {familyLab} from '@/lib/laboratories';
import {Arrow} from '@/components/Arrow';
import {ReadingMode} from '@/components/ReadingMode';
import {RecordTools} from '@/components/RecordTools';
import {CatalogueReturn} from '@/components/CatalogueReturn';
import {FigureExport} from '@/components/FigureExport';
import {SchoolLink} from '@/components/SchoolLink';
import {ResultPointExplorer} from '@/components/ResultPointExplorer';
import {visualText} from '@/lib/visual-language';
import {ModelCurves} from '@/components/experiments/ModelCurves';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {LOCALES, fmtDate, isLocale, pick, type Locale} from '@/lib/i18n';
import {DesiTracerComparison, NonPhantomProfile, desiTracerAnchor, desiTracerSlug} from '@/components/DossierFitComparisons';
import {PairChart, pairOf} from '@/components/PairChart';
import {SensitivityChart} from '@/components/SensitivityChart';
import {redshiftId} from '@/components/RedshiftFigure';
import {RedshiftRecord} from '@/components/RedshiftRecord';
import {currentMethod, DATASETS, recordProvenance, getDossier, getManifest, getResult, getResults, lastDossierCorrection} from '@/lib/data';
import {familyFor, pathSlug} from '@/lib/families';
import {scientificText, sameText, releaseLabel} from '@/lib/format';
import {D, tr} from '@/lib/dict';
import {href, pageMeta} from '@/lib/seo';
import {compilations, sensitivityPoints, sensitivityRows} from '@/lib/sensitivity';
import {readResult} from '@/lib/editorial';
import type {Result} from '@/lib/schemas';

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.flatMap(locale => getResults().map(item => ({locale, slug: pathSlug(item, locale)})));

export async function generateMetadata({params}: {params: Promise<{locale: string; slug: string}>}) {
  const {locale, slug} = await params;
  const item = getResult(slug);
  if (!isLocale(locale) || !item) return {};
  const paths = item.slugs ? {pt: `/results/${item.slugs.pt}`, en: `/results/${item.slugs.en}`} : undefined;
  const question=visualText(readResult(item,locale).question,locale);
  const context=runLabel(item,locale);
  return pageMeta(locale, `/results/${slug}`, [question,context,item.id].filter(Boolean).join(' · '),
    [context,pick(item.result,locale).slice(0,180),item.id].filter(Boolean).join(' · '),paths);
}

function Block({id, title, children, className = ''}: {id?: string; title: string; children: React.ReactNode; className?: string}) {
  return (
    <section id={id} className={`record-block ${className}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Figure({item, locale, figure}: {item: Result; locale: Locale; figure: Result['figure']}) {
  if (!figure) return null;
  const pair = figure === item.figure && pairOf(item);
  const series = figure.series.flatMap(entry => entry.points.map(point => ({label: pick(entry.label, locale), ...point})));
  if (!series.length) return null;
  const fmt = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en-GB', {maximumSignificantDigits: 9, notation:series.every(p=>Math.abs(p.y)<1e-6) ? 'scientific' : 'standard'});
  const unit = figure.y.unit ? ` ${figure.y.unit}` : '';
  return (
    <figure className="record-figure" data-figure-id={figure.id}>
      <figcaption>
        <p className="kicker">{tr(D.results.figure, locale)}</p>
        {!pair && <p className="record-figure-label">{visualText(pick(figure.y.label, locale),locale)}</p>}
      </figcaption>
      {pair ? <PairChart item={item} locale={locale} /> : (
        <><ResultPointExplorer points={series} locale={locale} unit={unit}/><details><summary>{locale==='pt'?'Todas as medidas':'All measurements'}</summary><ul className="record-values" role="list">
          {series.map((point, index) => (
            <li key={index}>
              <p className="record-value">{fmt.format(point.y)}{unit}</p>
              {point.low !== undefined && point.high !== undefined && <p className="record-interval">[{fmt.format(point.low)}, {fmt.format(point.high)}]{unit}</p>}
              <p className="record-point-label">{visualText(scientificText(point.label, locale),locale)}</p>
            </li>
          ))}
        </ul></details></>
      )}
      {!sameText(pick(figure.caption, locale), pick(item.result, locale)) && <p className="record-figure-caption">{visualText(scientificText(pick(figure.caption, locale), locale),locale)}</p>}
      <details><summary>{locale==='pt'?'Definição original da medida':'Original measurement definition'}</summary><p>{pick(figure.y.label,locale)} · {pick(figure.caption,locale)}</p></details>
      {!pair && <FigureExport analysis={item.id} figureId={figure.id} locale={locale} title={pick(figure.y.label,locale)} unit={figure.y.unit}
        note={pick(figure.caption,locale)} source={item.publicSource?.source.url ?? 'NEXO · atlas-public.json'}
        points={series.map(p=>({label:p.label, value:p.y, low:p.low, high:p.high}))} />}
      <p className="record-source">{tr(D.results.figureSource, locale)}: <Link className="text-link" href={href(locale, '/data')}>{locale === 'pt' ? 'Catálogo público de resultados' : 'Public results catalogue'}</Link></p>
    </figure>
  );
}

export default async function ResultPage({params}: {params: Promise<{locale: string; slug: string}>}) {
  const {locale, slug} = await params;
  const item = getResult(slug);
  if (!isLocale(locale) || !item) notFound();
  const dossier = getDossier(item.id);
  const figures = [...(item.additionalFigures ?? []), ...(item.figure ? [item.figure] : [])];
  const panels = figures.map(figure => <Figure key={figure.id} figure={figure} item={item} locale={locale}/>);
  if (item.id === redshiftId && dossier) return (
    <RedshiftRecord item={item} dossier={dossier} locale={locale} archivedFigures={panels} />
  );
  const reading = readResult(item, locale);
  const R = D.results;
  const approval = item.approval;
  const family = familyFor(getResults(), item);
  const limitations = figures.flatMap(figure => figure.limitations);
  const interpretation = pick(item.answer, locale);
  const duplicated = sameText(interpretation, pick(item.result, locale)) ||
    limitations.some(limit => sameText(interpretation, pick(limit, locale)));
  const pt = locale === 'pt';
  const strip = sensitivityPoints(getResults(), locale);
  const inStrip = strip.some(point => point.id === item.slug);
  const snapshot = getManifest().generatedFrom;
  const correction = lastDossierCorrection(dossier);
  const mentioned = DATASETS.filter(([, pattern]) => pattern.test(`${item.question.en} ${item.method.en} ${item.result.en}`)).map(([name]) => name);
  const missing = pt ? 'Não informado na fonte' : 'Not reported by the source';
  const {code: scripts, artifacts, bundle, reference: source, analysisDate} = recordProvenance(item);
  const code = [...scripts,...artifacts];
  if (bundle) code.push({label: pick(bundle.label, locale), url: bundle.url});
  const conditions = limitations.map(entry => scientificText(pick(entry, locale), locale))
    .filter((entry, index, entries) => !sameText(entry, scientificText(reading.limit, locale)) &&
      !entries.slice(0, index).some(previous => sameText(entry, previous)));
  const limitCount = conditions.length;
  const hasConditions = limitations.length > 0;
  const rows: Array<[string, React.ReactNode]> = [
    ...(approval?.dataset ? [[tr(R.dataset, locale), approval.dataset] as [string, React.ReactNode]] : []),
    ...(approval?.dataVersion ? [[tr(R.dataVersion, locale), approval.dataVersion] as [string, React.ReactNode]] : []),
    ...(approval?.model ? [[tr(R.model, locale), approval.model] as [string, React.ReactNode]] : []),
    ...(approval?.statMethod ? [[tr(R.statMethod, locale), approval.statMethod] as [string, React.ReactNode]] : []),
    ...(item.publishedAt ? [[tr(R.publicRecordDate, locale), <time dateTime={item.publishedAt}>{fmtDate(item.publishedAt, locale)}</time>] as [string, React.ReactNode]] : []),
    [tr(R.updated, locale), <time dateTime={item.updatedAt}>{fmtDate(item.updatedAt, locale)}</time>]
  ];
  return (
    <article>
      <header className="record-head dark-chapter">
        <div className="wrap record-head-inner">
          <div className="record-links">
          <CatalogueReturn familyKey={family?.slugs.en} locale={locale}/>
          {family && <Link href={href(locale, '/results/families/' + pathSlug(family, locale))} prefetch={false} className="text-link record-back">← {locale === 'pt' ? 'Voltar à pergunta científica' : 'Back to research question'}</Link>}
          </div>
          <div className="record-meta"><span>{pt ? 'Execução individual' : 'Individual run'} · <time dateTime={item.updatedAt}>{fmtDate(item.updatedAt, locale)}</time></span></div>
          <h1>{visualText(reading.question,locale)}</h1>
          <div className="analysis-context"><span>{runLabel(item,locale)}</span><code>{item.id}</code></div>
          <ReadingMode locale={locale} technical={<>
            <p className="record-deck">{scientificText(pick(item.question,locale),locale)}</p>
            <p>{scientificText(pick(item.result,locale),locale)}</p>
            <p>{scientificText(pick(currentMethod(item),locale),locale)}</p>
          </>}>
            <p className="record-deck">{visualText(reading.finding,locale)}</p>
          </ReadingMode>
          {item.statusSource !== 'default' && <p className="record-status-note">{approval?.statusNote ? pick(approval.statusNote, locale) : tr(D.status[item.status].d, locale)}</p>}
        </div>
      </header>
      {figures.length > 0 && <div className="wrap journal-main-figure">
        {panels}
      </div>}
      <section className="wrap brief-reading" aria-label={pt ? 'Contexto da análise' : 'Analysis context'}>
        <div><h2>{pt ? 'Contexto científico' : 'Scientific context'}</h2><p>{visualText(reading.why,locale)}</p></div>
        <div className="visible-limit" id={hasConditions && !limitCount ? "limits" : undefined}><strong>{pt ? 'Leitura do resultado' : 'Result interpretation'}</strong><p>{visualText(reading.limit,locale)}</p><p className="evidence-explained">{tr(D.status[item.status].d, locale)}</p></div>
        <nav className="reading-jumps" aria-label={pt ? 'Aprofundar este resultado' : 'Explore this result'}><a href="#result">{pt ? 'O resultado' : 'The result'} ↓</a><a href="#method">{pt ? 'Como foi testado' : 'How it was tested'} ↓</a><a href="#record-provenance-title">{pt ? 'Dados, código e fontes' : 'Data, code and sources'} ↓</a></nav>
      </section>
      <div className="wrap page-body record-layout">
        <div className="record-reading">
          <Block id="question" title={tr(R.question, locale)}><p>{visualText(scientificText(pick(item.question, locale), locale),locale)}</p></Block>
          <div className="card record-evidence">
            <Block id="result" title={tr(R.result, locale)}><p>{visualText(scientificText(pick(item.result, locale), locale),locale)}</p></Block>
            {limitCount > 0 && (
              <Block id="limits" className="record-limits" title={tr(R.limits, locale)}>{dossier?.corrections?.length ? <p className="record-correction">{pt ? 'O resumo de origem apresenta as condições do teste; as correções e os valores adicionais constam na reexecução abaixo.' : 'The source summary specifies the test conditions; corrections and additional values appear in the rerun below.'}</p> : null}<ul>{conditions.map((entry, index) => <li key={index}>{visualText(entry,locale)}</li>)}</ul></Block>
            )}
          </div>
          <Block id="method" title={tr(R.method, locale)}>
            <p>{visualText(scientificText(pick(currentMethod(item), locale), locale),locale)}</p>
            {dossier?.corrections?.map(entry => (
              <p key={entry.date} className="record-correction"><strong>{pt ? 'Correção de' : 'Correction of'} <time dateTime={entry.date}>{fmtDate(entry.date, locale)}</time>.</strong> {visualText(scientificText(pick(entry.note, locale), locale),locale)}</p>
            ))}
          </Block>
          <details className="record-block"><summary>{pt?'Registro técnico completo':'Full technical record'}</summary><p>{reading.question}</p><p>{reading.finding}</p><p>{reading.why}</p><p>{reading.limit}</p><p>{scientificText(pick(item.question,locale),locale)}</p><p>{scientificText(pick(item.result,locale),locale)}</p><p>{scientificText(pick(currentMethod(item),locale),locale)}</p><ul>{conditions.map((entry,index)=><li key={index}>{entry}</li>)}</ul><p>{scientificText(interpretation,locale)}</p></details>
          {dossier?.rerun && (
            <Block id="rerun" title={pt ? 'Reexecução do código publicado' : 'Rerun of the published code'}>
              <p>{pt ? 'Valores obtidos ao rodar novamente o script em' : 'Values returned when the script was run again on'} <time dateTime={dossier.rerun.date}>{fmtDate(dossier.rerun.date, locale)}</time>.</p>
              <table className="record-rerun">
                <thead><tr><th scope="col">{pt ? 'Ajuste' : 'Fit'}</th><th scope="col">{pt ? 'Valor' : 'Value'}</th></tr></thead>
                <tbody>{dossier.rerun.values.map((entry, index) => <tr key={index}><th scope="row">{scientificText(pick(entry.label, locale), locale)}</th><td>{pick(entry.value, locale)}</td></tr>)}</tbody>
              </table>
            </Block>
          )}
          {inStrip && (
            <SensitivityChart
              rows={sensitivityRows(strip)} series={compilations(strip)} locale={locale} highlight={item.slug}
              title={pt ? 'Comparação com outras análises' : 'Comparison with other analyses'}
              lead={pt ? 'O ponto destacado corresponde a este registro. As demais análises usam diferentes combinações de dados e priors.' : 'The highlighted point is this record; other analyses use different combinations of data and priors.'}
            />
          )}
          {!duplicated && <Block title={tr(R.answer, locale)}><p>{visualText(scientificText(interpretation, locale),locale)}</p></Block>}
          {approval?.plain && <Block title={tr(R.plain, locale)}><p>{scientificText(pick(approval.plain.summary, locale), locale)}</p><p>{scientificText(pick(approval.plain.why, locale), locale)}</p></Block>}
          {approval?.references && approval.references.length > 0 && (
            <Block title={tr(R.refs, locale)}><ul>{approval.references.map(reference => <li key={reference.label}>{reference.url ? <a className="text-link" href={reference.url} rel="noopener noreferrer">{reference.label}</a> : reference.label}{reference.doi ? ` · doi:${reference.doi}` : ''}{reference.arxiv ? ` · arXiv:${reference.arxiv}` : ''}</li>)}</ul></Block>
          )}
          {approval?.code && approval.code.length > 0 && <Block title={tr(R.code, locale)}><ul>{approval.code.map(entry => <li key={entry.url}><a className="text-link" href={entry.url} rel="noopener noreferrer">{entry.label}</a></li>)}</ul></Block>}
        </div>
        <aside className="card record-provenance" aria-labelledby="record-provenance-title">
          <h2 id="record-provenance-title">{pt ? 'Dados e proveniência' : 'Data and provenance'}</h2>
          <nav className="dossier-index" aria-label={pt ? 'Neste registro' : 'In this record'}>
            <a href="#question">{tr(R.question, locale)}</a>
            <a href="#method">{tr(R.method, locale)}</a>
            <a href="#result">{tr(R.result, locale)}</a>
            {item.slug === desiTracerSlug && <a href={'#' + desiTracerAnchor}>{pt ? 'Retirada por traçador' : 'Tracer exclusions'}</a>}
            {dossier?.nonPhantomProfile && <a href="#non-phantom-profile">{pt ? 'Exclusão da energia escura fantasma' : 'Excluding phantom dark energy'}</a>}
            {hasConditions && <a href="#limits">{tr(R.limits, locale)}{limitCount > 0 ? ` (${limitCount})` : ""}</a>}
          </nav>
          <dl>
            <div>
              <dt>{pt ? 'Dados usados' : 'Data used'}</dt>
              <dd>
                {dossier ? (
                  <ul role="list" className="dossier-data">
                    {dossier.datasets.map(entry => (
                      <li key={entry.name}>
                        <strong title={entry.name}>{entry.name==='eROSITA: resumos publicados de S₈'?(pt?'eROSITA: resumos publicados da amplitude das estruturas':'eROSITA: published structure amplitude summaries'):entry.name==='H₀ e densidade observada de energia escura'?(pt?'Ritmo da expansão atual e densidade observada de energia escura':'Expansion rate today and observed dark energy density'):entry.name}</strong>
                        <span>{visualText(pick(entry.role,locale),locale)}</span>
                        <span>Release: {entry.release ? releaseLabel(entry.release) : missing}</span>
                        {entry.table && <span>{pt ? 'Tabela' : 'Table'}: {entry.table}</span>}
                        {entry.reference && (entry.reference.url
                          ? <a className="text-link" href={entry.reference.url} target="_blank" rel="noopener noreferrer">{entry.reference.label} <Arrow out /></a>
                          : <span>{entry.reference.label}</span>)}
                      </li>
                    ))}
                  </ul>
                ) : mentioned.length > 0 ? (
                  <>{mentioned.join(', ')}<span className="dossier-note">{pt ? 'Conjuntos citados no resumo.' : 'Datasets cited in the summary.'}</span></>
                ) : approval?.dataset ?? (pt ? 'A fonte não identifica o conjunto de dados.' : 'The source does not identify the dataset.')}
              </dd>
            </div>
            <div>
              <dt>{pt ? 'Origem do registro' : 'Record origin'}</dt>
              <dd>{item.publicSource ? <>
                {bundle && <span className="dossier-note">{pt ? 'Análise do NEXO sobre dados públicos.' : 'NEXO analysis of public data.'}</span>}
                {pt ? 'Data da fonte pública' : 'Public source date'} <time dateTime={item.publicSource.sourceDate}>{fmtDate(item.publicSource.sourceDate, locale)}</time>.
                <span className="dossier-note">{pick(item.publicSource.review, locale)}</span>
              </> : <>
                <time dateTime={snapshot.latestUpdate}>{fmtDate(snapshot.latestUpdate, locale)}</time>
                <span className="dossier-note"><a className="text-link" href="/atlas-public.json">{pt ? 'Catálogo público (JSON)' : 'Public catalogue (JSON)'}</a></span>
              </>}</dd>
            </div>
            <div>
              <dt>{tr(R.code, locale)}</dt>
              <dd>
                {code.length ? (
                  <ul role="list" className="dossier-data">
                    {code.map(entry => <li key={entry.url}><a className="text-link" href={entry.url} target="_blank" rel="noopener noreferrer">{entry.label} <Arrow out /></a></li>)}
                  </ul>
                ) : pt ? 'Nenhum código vinculado a esta ficha.' : 'No code linked to this record.'}
              </dd>
            </div>
            {source && <div>
              <dt>{pt ? 'Referência da fonte' : 'Source reference'}</dt>
              <dd><a className="text-link" href={source.url}>{pick(source.label, locale)} <Arrow out /></a></dd>
            </div>}
            <div>
              <dt>{pt ? 'Data da análise' : 'Analysis date'}</dt>
              <dd>{analysisDate ? <time dateTime={analysisDate}>{fmtDate(analysisDate, locale)}</time> : (pt ? 'Data não informada na fonte' : 'Date not reported by the source')}</dd>
            </div>
            {correction && <div><dt>{pt ? 'Última correção editorial' : 'Last editorial correction'}</dt><dd><time dateTime={correction}>{fmtDate(correction, locale)}</time></dd></div>}
            {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          {approval?.parameters && approval.parameters.length > 0 && (
            <>
              <details><summary>{tr(R.params, locale)}</summary>
              <ul role="list">{approval.parameters.map(entry => <li key={entry.name}>{entry.name} = {scientificText(entry.value, locale)}</li>)}</ul></details>
            </>
          )}
          <RecordTools item={item} locale={locale} />
          <p className="record-provenance-note">{pt
            ? 'A proveniência reúne as informações declaradas na fonte de cada registro.'
            : 'Provenance brings together the information stated in the source of each record.'}</p>
          <Link href={href(locale, '/data')} prefetch={false} className="text-link arrow-link">{tr(D.data.title, locale)}</Link>
        </aside>
      </div>
      {(item.slug === desiTracerSlug || dossier?.nonPhantomProfile) && (
        <div className="wrap pb-12">
          {item.slug === desiTracerSlug && <><DesiTracerComparison locale={locale} /><ModelCurves locale={locale} desi /></>}
          {dossier?.nonPhantomProfile && <NonPhantomProfile profile={dossier.nonPhantomProfile} locale={locale} />}
        </div>
      )}
      {family && family.records.length>1 && <section className="wrap run-links">
        <h2>{pt?'Outras execuções da mesma pergunta':'Other runs for this question'}</h2>
        <p>{pt?'Compare as condições de cada teste. As execuções podem compartilhar observações.':'Compare the conditions of each test. Runs can share observations.'}</p>
        <ul>{family.records.filter(r=>r.id!==item.id).slice(0,3).map(r=><li key={r.slug}>
          <Link prefetch={false} href={href(locale,'/results/'+pathSlug(r,locale))}>{pick(r.question,locale)}</Link>
        </li>)}</ul>
        <Link className="text-link" prefetch={false} href={href(locale,'/results/families/'+pathSlug(family,locale))+'#variants-heading'}>{pt?'Ver todas as execuções':'See all runs'}</Link>
      </section>}
      <div className="wrap"><SchoolLink locale={locale} lab={family && familyLab(family)} /></div>
    </article>
  );
}
