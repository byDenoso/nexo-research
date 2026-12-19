import {RunComparison} from '@/components/RunComparison';
import {runLabel} from '@/lib/run-label';
import {firstCut, redshiftId} from '@/components/RedshiftFigure';
import {familyLab} from '@/lib/laboratories';
import {Arrow} from '@/components/Arrow';
import {ReadingMode} from '@/components/ReadingMode';
import {CatalogueReturn} from '@/components/CatalogueReturn';
import {SchoolLink} from '@/components/SchoolLink';
import {toFamilyRows} from '@/lib/rows';
import {sensitivityPoints} from '@/lib/sensitivity';
import {visualText} from '@/lib/visual-language';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {CatalogueHeading} from '@/components/CatalogueHeading';
import {CatalogueTitle} from '@/components/CatalogueTitle';
import {desiTracerAnchor, desiTracerSlug} from '@/components/DossierFitComparisons';
import {FamilyFigure} from '@/components/FamilyFigure';
import {D, tr} from '@/lib/dict';
import {familyHeading, familyEntry, readResult} from '@/lib/editorial';
import {currentMethod, getResults} from '@/lib/data';
import {getFamilies, getFamily, pathSlug} from '@/lib/families';
import {LOCALES, fmtDate, isLocale, pick} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.flatMap(locale =>
  getFamilies(getResults()).map(family => ({locale, family: pathSlug(family, locale)}))
);

export async function generateMetadata({params}: {params: Promise<{locale: string; family: string}>}) {
  const {locale, family: slug} = await params;
  if (!isLocale(locale)) return {};
  const family = getFamily(getResults(), slug);
  const paths = family?.slugs ? {pt: '/results/families/' + family.slugs.pt, en: '/results/families/' + family.slugs.en} : undefined;
  return family ? pageMeta(locale, '/results/families/' + slug, familyHeading(family, locale), pick(family.description, locale), paths) : {};
}

export default async function FamilyPage({params}: {params: Promise<{locale: string; family: string}>}) {
  const {locale, family: slug} = await params;
  if (!isLocale(locale)) notFound();
  const family = getFamily(getResults(), slug);
  if (!family) notFound();
  const entry = familyEntry(family), reading = readResult(entry, locale), pt = locale === 'pt';
  const group = toFamilyRows(getFamilies(getResults()), locale).find(row => row.slug === slug || row.related?.some(r => r.slug === slug));
  const recordsLabel = pt
    ? (family.records.length === 1 ? 'registro' : 'registros')
    : (family.records.length === 1 ? 'record' : 'records');
  const records = `${family.records.length} ${recordsLabel}`;
  const points = sensitivityPoints(family.records, locale);
  const point = points.find(p => p.id === entry.slug);
  const format = new Intl.NumberFormat(pt?'pt-BR':'en-GB',{maximumFractionDigits:3});
  const percent = new Intl.NumberFormat(pt?'pt-BR':'en-GB',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1});
  const runs = [entry,...family.records.filter(r => r !== entry)].map(item => {
    const value = points.find(p => p.id === item.slug);
    return {
      id:item.id, label:runLabel(item,locale), url:href(locale,'/results/'+pathSlug(item,locale)),
      question:pick(item.question,locale), answer:pick(item.result,locale), updated:fmtDate(item.updatedAt,locale),
      cut: value ? {sample:value.compilation, range:format.format(value.zLow)+'–'+format.format(value.zHigh), value:value.value} : undefined
    };
  });
  const figure = FamilyFigure({family, locale});
  const tracer = family.slug === 'bao-tracer-exclusion' ? getResults().find(item => item.slug === desiTracerSlug) : undefined;
  return (
    <article className="journal-family">
      <header className="record-head dark-chapter">
        <div className="wrap record-head-inner">
          <CatalogueReturn familyKey={family?.slugs.en} locale={locale} />
          <p className="kicker">{group && group.slug !== slug
            ? (pt ? 'Investigação relacionada' : 'Related investigation')
            : (pt ? 'Pergunta científica' : 'Research question')}</p>
          <CatalogueTitle slug={family.slug}><CatalogueHeading title={familyHeading(family, locale)} /></CatalogueTitle>
          {entry.id === redshiftId && <div className="cut-lead">
            <p>{pt?'Queda no ganho de ajuste ao retirar supernovas entre z = 0,01 e 0,15':'Drop in fit improvement after removing supernovae at z = 0.01–0.15'}</p>
            <dl>{firstCut.map((value,i) => <div key={i}><dt>{i?'Union3':'DES-SN5YR'}</dt><dd>{percent.format(value)}</dd></div>)}</dl>
          </div>}
          <ReadingMode locale={locale} technical={<>
            <p className="record-status-note">{pick(family.title, locale)}</p>
            <p>{pick(family.description,locale)}</p>
            <p>{pick(currentMethod(entry),locale)}</p>
          </>}>
            <p className="record-status-note">{visualText(pick(family.description,locale),locale)}</p>
          </ReadingMode>
          <p className="family-subhead">{!group?.related && `${records} · `}{pt ? 'Último registro' : 'Latest record'} <time dateTime={family.updatedAt}>{fmtDate(family.updatedAt, locale)}</time></p>
          {group?.related && <details className="journal-group">
            <summary>{pt ? `${records} nesta página · ${group.recordCount} no grupo` : `${records} on this page · ${group.recordCount} in this group`}</summary>
            <ul>{[{slug:group.slug,title:group.title,recordCount:group.recordCount-group.related.reduce((sum,r)=>sum+r.recordCount,0)}, ...group.related].map(r =>
              <li key={r.slug}><Link aria-current={r.slug===slug?'page':undefined} href={href(locale,'/results/families/'+r.slug)}>{r.title}</Link> · {r.recordCount}</li>)}</ul>
          </details>}
        </div>
      </header>
      <div className="wrap page-body family-layout">
        <section className="family-entry"><div><p className="kicker">{pt ? 'Resultado selecionado' : 'Selected result'}</p>{point && entry.id !== redshiftId && <div className="journal-measure">
            <strong>{Math.round(point.value)}%</strong>
            <span>{pt ? 'Redução da melhora do ajuste' : 'Reduction in fit improvement'} · {point.compilation}</span>
          </div>}
          <h2>{visualText(reading.finding,locale)}</h2><p>{visualText(reading.why,locale)}</p>{[reading.finding,reading.why,reading.limit].some(value=>visualText(value,locale)!==value)&&<details><summary>{pt?'Definições e leitura original':'Definitions and original interpretation'}</summary><p>{reading.finding}</p><p>{reading.why}</p><p>{reading.limit}</p></details>}<Link className="journal-button" href={href(locale, '/results/'+pathSlug(entry, locale))}>{pt ? 'Consultar análise' : 'Read the analysis'} <Arrow /></Link></div><div className="visible-limit"><strong>{pt ? 'Leitura desta execução' : 'Interpretation of this run'}</strong><p>{visualText(reading.limit,locale)}</p><p className="evidence-explained">{tr(D.status[entry.status].d, locale)}</p></div></section>
        <nav className="reading-jumps" aria-label={pt ? 'Nesta família' : 'In this family'}>{figure && <a href="#family-figure">{pt ? 'Compare os valores' : 'Compare the values'} ↓</a>}{runs.length > 1 && <a href="#compare-runs">{pt ? 'Comparar execuções' : 'Compare runs'} ↓</a>}</nav>
        {tracer && (
          <p><Link className="text-link arrow-link" href={href(locale, '/results/' + pathSlug(tracer, locale)) + '#' + desiTracerAnchor}>{pt ? 'Comparar os ajustes após retirar cada traçador do DESI DR2' : 'Compare fits after removing each DESI DR2 tracer'}</Link></p>
        )}
        {figure && <div id="family-figure">{figure}</div>}
        {runs.length > 1 && <RunComparison key={slug} rows={runs} locale={locale} />}
        <SchoolLink locale={locale} lab={familyLab(family)} />
      </div>
    </article>
  );
}
