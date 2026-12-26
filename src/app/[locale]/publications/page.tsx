import '@/app/documents.css';
import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import {getPublications} from '@/lib/data';
import {isLocale, pick, type Locale} from '@/lib/i18n';
import type {Publication} from '@/lib/schemas';
import {pageMeta} from '@/lib/seo';

const copy = {
  pt: {title: 'Publicações', lead: 'Artigos e preprints de Dener Pereira com DOI e acesso à fonte original.', published: 'Referências com DOI', preprint: 'Preprint em repositório', article: 'Artigo', data: 'Dados', code: 'Código'},
  en: {title: 'Publications', lead: 'Papers and preprints by Dener Pereira with a DOI and links to the original sources.', published: 'References with a DOI', preprint: 'Repository preprint', article: 'Article', data: 'Data', code: 'Code'},
};

type Props = {params: Promise<{locale: string}>};

export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '/publications', copy[locale].title, copy[locale].lead) : {};
}

function Entry({paper, locale}: {paper: Publication; locale: Locale}) {
  const t = copy[locale];
  return <li id={paper.id} className="scroll-mt-24">
    <p className="inst-label">{paper.state === 'PREPRINT' ? t.preprint : t.article}{paper.state === 'PUBLISHED' && paper.venue && <> · {paper.venue}</>}</p>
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
  return <>
    <img className="publication-imprint" src="/brand/lente-n.svg" alt="NEXO Research Institute" width="350" height="110"/>
    <PageHead title={t.title} lead={t.lead}/>
    <div className="wrap page-body publication-catalogue">
      <section className="mb-12" aria-labelledby="published">
        <h2 id="published" className="mb-4 text-2xl font-semibold">{t.published}</h2>
        <ul role="list" className="bibliography">{papers.map(paper => <Entry key={paper.id} paper={paper} locale={locale}/>)}</ul>
      </section>
    </div>
  </>;
}
