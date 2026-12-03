import {getCatalogueGroups} from '@/lib/catalogue-index';
import {visualText} from '@/lib/visual-language';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {CatalogueHeading} from '@/components/CatalogueHeading';
import {CatalogueTitle} from '@/components/CatalogueTitle';
import {desiTracerAnchor, desiTracerSlug} from '@/components/DossierFitComparisons';
import {FamilyFigure} from '@/components/FamilyFigure';
import {D, tr} from '@/lib/dict';
import {familyQuestion, familyEntry, readResult} from '@/lib/editorial';
import {getResults} from '@/lib/data';
import {getFamilies, pathSlug} from '@/lib/families';
import {LOCALES, fmtDate, isLocale, pick} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';

const publicFamilies = () => [...getCatalogueGroups(getResults()), ...getFamilies(getResults())];
const findFamily = (slug: string) => publicFamilies().find(family =>
  family.slug === slug || family.slugs.pt === slug || family.slugs.en === slug);

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.flatMap(locale =>
  publicFamilies().map(family => ({locale, family: pathSlug(family, locale)}))
);

export async function generateMetadata({params}: {params: Promise<{locale: string; family: string}>}) {
  const {locale, family: slug} = await params;
  if (!isLocale(locale)) return {};
  const family = findFamily(slug);
  const paths = family?.slugs ? {pt: '/results/families/' + family.slugs.pt, en: '/results/families/' + family.slugs.en} : undefined;
  return family ? pageMeta(locale, '/results/families/' + slug, pick(family.title, locale), pick(family.description, locale), paths) : {};
}

export default async function FamilyPage({params}: {params: Promise<{locale: string; family: string}>}) {
  const {locale, family: slug} = await params;
  if (!isLocale(locale)) notFound();
  const family = findFamily(slug);
  if (!family) notFound();
  const entry = familyEntry(family), reading = readResult(entry, locale), pt = locale === 'pt';
  const tracer = family.slug === 'bao-tracer-exclusion' ? getResults().find(item => item.slug === desiTracerSlug) : undefined;
  return (
    <article>
      <header className="record-head dark-chapter">
        <div className="wrap record-head-inner">
          <Link className="text-link record-back" href={href(locale, '/results')}>← {locale === 'pt' ? 'Todas as perguntas' : 'All questions'}</Link>
          <p className="kicker">{locale === 'pt' ? 'Pergunta científica' : 'Research question'}</p>
          <CatalogueTitle slug={family.slug}><CatalogueHeading title={visualText(familyQuestion(family, locale),locale)} /></CatalogueTitle>
          <p className="record-status-note">{visualText(pick(family.description, locale),locale)}</p>{pick(family.description,locale)!==visualText(pick(family.description,locale),locale)&&<details><summary>{pt?'Descrição técnica':'Technical description'}</summary><p>{pick(family.description,locale)}</p></details>}
          <p className="family-subhead">{family.records.length} {locale === 'pt' ?
            (family.records.length === 1 ? 'registro' : 'registros') :
            (family.records.length === 1 ? 'record' : 'records')} · {locale === 'pt' ? 'Último registro' : 'Latest record'}: {fmtDate(family.updatedAt, locale)}</p>
        </div>
      </header>
      <div className="wrap page-body family-layout">
        {family.sections && (
          <section aria-labelledby="variants-heading">
            <h2 id="variants-heading" className="family-section-title">{pt ? 'Análises e variantes' : 'Analyses and variants'}</h2>
            <p>{pt ? 'Os números de cada análise correspondem às suas próprias condições de ajuste.' : 'Each analysis reports numbers under its own fitting conditions.'}</p>
            {family.featured && (
              <p><Link className="text-link" href={href(locale, '/results/' + pathSlug(entry, locale))}>{pt ? 'Consultar a análise em destaque' : 'Read the featured analysis'}</Link></p>
            )}
            <ol className="family-records">
              {family.sections.map(section => (
                <li className="family-record" key={section.slug}>
                  <h3><Link className="text-link" prefetch={false} href={href(locale, '/results/families/' + pathSlug(section, locale))}>{visualText(familyQuestion(section, locale), locale)}</Link></h3>
                  <p>{section.records.length} {pt ? (section.records.length === 1 ? 'execução documentada' : 'execuções documentadas') : (section.records.length === 1 ? 'documented run' : 'documented runs')}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
        {!family.sections && <>
        <p className="card family-method-note">{locale === 'pt' ?
          'Os testes respondem à mesma pergunta e são apresentados individualmente, com seus dados, priors, métodos e estado científico. As medidas e a significância correspondem à configuração de cada execução.' :
          'Tests address the same question and are presented individually with their data, priors, methods and scientific status. Measurements and significance correspond to the configuration of each run.'}</p>
        <section className="family-entry"><div><p className="kicker">{pt ? 'Resultado selecionado' : 'Selected result'}</p><h2>{visualText(reading.finding,locale)}</h2><p>{visualText(reading.why,locale)}</p>{[reading.finding,reading.why,reading.limit].some(value=>visualText(value,locale)!==value)&&<details><summary>{pt?'Definições e leitura original':'Definitions and original interpretation'}</summary><p>{reading.finding}</p><p>{reading.why}</p><p>{reading.limit}</p></details>}<Link className="journal-button" href={href(locale, '/results/'+pathSlug(entry, locale))}>{pt ? 'Consultar análise' : 'Read the analysis'} →</Link></div><div className="visible-limit"><strong>{pt ? 'Leitura desta execução' : 'Interpretation of this run'}</strong><p>{visualText(reading.limit,locale)}</p><p className="evidence-explained">{tr(D.status[entry.status].d, locale)}</p></div></section>
        <nav className="reading-jumps" aria-label={pt ? 'Nesta família' : 'In this family'}><a href="#family-figure">{pt ? 'Compare os valores' : 'Compare the values'} ↓</a><a href="#variants-heading">{pt ? 'Todas as execuções' : 'All runs'} ↓</a></nav>
        {tracer && (
          <p><Link className="text-link arrow-link" href={href(locale, '/results/' + pathSlug(tracer, locale)) + '#' + desiTracerAnchor}>{pt ? 'Comparar os ajustes após retirar cada traçador do DESI DR2' : 'Compare fits after removing each DESI DR2 tracer'}</Link></p>
        )}
        <div id="family-figure"><FamilyFigure family={family} locale={locale} /></div>
        <section aria-labelledby="variants-heading">
          <h2 id="variants-heading" className="family-section-title">{locale === 'pt' ? 'Execuções e variações' : 'Runs and variants'}</h2>
          <ol className="family-records">
            {family.records.map(item => (
              <li className="card family-record" key={item.slug}>
                <h3>{visualText(pick(item.question, locale),locale)}</h3>
                <p className="family-record-result">{visualText(pick(item.result, locale),locale)}</p>{(visualText(pick(item.question,locale),locale)!==pick(item.question,locale)||visualText(pick(item.result,locale),locale)!==pick(item.result,locale))&&<details><summary>{pt?'Texto da medida original':'Original measurement wording'}</summary><p>{pick(item.question,locale)}</p><p>{pick(item.result,locale)}</p></details>}
                <div className="family-record-foot">
                  <time dateTime={item.updatedAt}>{fmtDate(item.updatedAt, locale)}</time>
                  <Link prefetch={false} className="text-link" href={href(locale, '/results/' + pathSlug(item, locale))}>{locale === 'pt' ? 'Detalhes da análise' : 'Analysis details'}</Link>
                </div>
              </li>
            ))}
          </ol>
        </section>
        </>}
      </div>
    </article>
  );
}
