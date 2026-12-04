import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import {getPublications} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {isLocale, pick, type Locale} from '@/lib/i18n';
import type {Publication} from '@/lib/schemas';
import {pageMeta} from '@/lib/seo';

const copy = {
  pt: {articles: 'Artigos publicados', preprints: 'Preprints', manuscripts: 'Manuscritos', closed: 'Submissões devolvidas ou retiradas', data: 'Dados', code: 'Código'},
  en: {articles: 'Published articles', preprints: 'Preprints', manuscripts: 'Manuscripts', closed: 'Returned or withdrawn submissions', data: 'Data', code: 'Code'},
};

type Props = {params: Promise<{locale: string}>};

export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '/publications', tr(D.pubs.title, locale), tr(D.pubs.lead, locale)) : {};
}

function Entry({paper, locale}: {paper: Publication; locale: Locale}) {
  const t = copy[locale];
  const outlet = paper.venue ?? paper.repository;
  return <li id={paper.id} className="scroll-mt-24">
    <p className="inst-label">{tr(D.pubState[paper.state], locale)}{outlet && <> · {outlet}</>}</p>
    <h3 className="mt-2 text-xl font-semibold">{paper.title}</h3>
    <p className="mt-1 text-sm">{paper.authors.join(', ')} · {paper.date.slice(0, 4)}</p>
    {paper.editorialStage && <p className="mt-1 text-sm">{pick(paper.editorialStage, locale)}</p>}
    <p className="mt-2">{pick(paper.abstract, locale)}</p>
    {(paper.doi || paper.preprintDoi || paper.data || paper.code) && <div className="mt-3 flex flex-wrap gap-4">
      {paper.doi && <a className="text-link" href={'https://doi.org/' + paper.doi}>DOI · {paper.doi}</a>}
      {paper.preprintDoi && <a className="text-link" href={'https://doi.org/' + paper.preprintDoi}>
        {tr(D.pubState.PREPRINT, locale)}{paper.repository && <> · {paper.repository}</>}
      </a>}
      {paper.data && <a className="text-link" href={paper.data}>{t.data}</a>}
      {paper.code && <a className="text-link" href={paper.code}>{t.code}</a>}
    </div>}
  </li>;
}

export default async function PublicationsPage({params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const papers = getPublications().sort((a, b) => Number(b.topic === 'expansion') - Number(a.topic === 'expansion'));
  const groups = [
    {id: 'published', title: t.articles, entries: papers.filter(p => p.state === 'PUBLISHED')},
    {id: 'preprints', title: t.preprints, entries: papers.filter(p => p.state === 'PREPRINT')},
    {id: 'manuscripts', title: t.manuscripts, entries: papers.filter(p => p.state === 'ACCEPTED' || p.state === 'UNDER_REVIEW' || p.state === 'SUBMITTED')},
    {id: 'returned-withdrawn', title: t.closed, entries: papers.filter(p => p.state === 'RETURNED' || p.state === 'WITHDRAWN')},
  ];
  return <>
    <PageHead title={tr(D.pubs.title, locale)} lead={tr(D.pubs.lead, locale)}/>
    <div className="wrap page-body">
      {groups.filter(group => group.entries.length > 0).map(group => <section key={group.id} className="mb-12" aria-labelledby={group.id}>
        <h2 id={group.id} className="mb-4 text-2xl font-semibold">{group.title}</h2>
        <ul role="list" className="bibliography">{group.entries.map(paper => <Entry key={paper.id} paper={paper} locale={locale}/>)}</ul>
      </section>)}
    </div>
  </>;
}
