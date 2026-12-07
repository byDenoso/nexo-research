import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import {getPublications} from '@/lib/data';
import {isLocale, pick, type Locale} from '@/lib/i18n';
import type {Publication} from '@/lib/schemas';
import {pageMeta} from '@/lib/seo';

const copy = {
  pt: {title: 'Publicações', lead: 'Artigos e preprints de Dener Pereira, organizados por situação editorial.', published: 'Publicados (com DOI)', review: 'Em avaliação', preprint: 'Preprint em repositório', article: 'Artigo publicado', accepted: 'Aceito', underReview: 'Em avaliação', data: 'Dados', code: 'Código'},
  en: {title: 'Publications', lead: 'Papers and preprints by Dener Pereira, grouped by editorial status.', published: 'Published (with DOI)', review: 'Under review', preprint: 'Repository preprint', article: 'Published article', accepted: 'Accepted', underReview: 'Under review', data: 'Data', code: 'Code'},
};

type Props = {params: Promise<{locale: string}>};

export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '/publications', copy[locale].title, copy[locale].lead) : {};
}

function Entry({paper, locale}: {paper: Publication; locale: Locale}) {
  const t = copy[locale];
  const status = paper.editorialStage ? pick(paper.editorialStage, locale) :
    ({PREPRINT: t.preprint, PUBLISHED: t.article, ACCEPTED: t.accepted, SUBMITTED: locale === 'pt' ? 'Submetido' : 'Submitted', UNDER_REVIEW: t.underReview} as Partial<Record<Publication['state'], string>>)[paper.state];
  return <li id={paper.id} className="scroll-mt-24">
    <p className="inst-label">{status}{paper.venue && <> · {paper.venue}</>}</p>
    <h3 className="mt-2 text-xl font-semibold">{paper.title}</h3>
    <p className="mt-1 text-sm">{paper.authors.join(', ')} · {paper.date.slice(0, 4)}</p>
    <p className="mt-2">{pick(paper.abstract, locale)}</p>
    {(paper.doi || paper.data || paper.code) && <div className="mt-3 flex flex-wrap gap-4">
      {paper.doi && <a className="text-link" href={'https://doi.org/' + paper.doi}>DOI · {paper.doi}</a>}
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
    {id: 'published', title: t.published, entries: papers.filter(p => p.doi && ['PUBLISHED','PREPRINT','ACCEPTED'].includes(p.state))},
    {id: 'review', title: t.review, entries: papers.filter(p => p.state === 'UNDER_REVIEW' || p.state === 'SUBMITTED')},
  ];
  return <>
    <PageHead title={t.title} lead={t.lead}/>
    <div className="wrap page-body">
      {groups.filter(group => group.entries.length > 0).map(group => <section key={group.id} className="mb-12" aria-labelledby={group.id}>
        <h2 id={group.id} className="mb-4 text-2xl font-semibold">{group.title}</h2>
        <ul role="list" className="bibliography">{group.entries.map(paper => <Entry key={paper.id} paper={paper} locale={locale}/>)}</ul>
      </section>)}
    </div>
  </>;
}
