import '@/app/documents.css';
import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import Link from 'next/link';
import {Arrow} from '@/components/Arrow';
import {fmtDate} from '@/lib/i18n';
import styles from './publications.module.css';
import {getPublications, toBibtex} from '@/lib/data';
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
  const pt=locale==='pt';
  return <li id={paper.id}>
    <header>
      <p>{paper.state === 'PREPRINT' ? t.preprint : t.article}{paper.state === 'PUBLISHED' && paper.venue && <> · {paper.venue}</>}</p>
      <p>{paper.authors.join(', ')}</p>
      <time dateTime={paper.date}>{fmtDate(paper.date,locale)}</time>
    </header>
    <div>
      <h3 lang={paper.id==='pantheon-transition'?'en':undefined}>{paper.title}</h3>
      <p className={styles.abstract}>{pick(paper.abstract,locale)}</p>
      <div className={styles.actions}>
        {paper.doi && <a className={styles.doi} href={'https://doi.org/'+paper.doi}><span>DOI · {paper.doi}</span><Arrow out/></a>}
        <a href={'data:application/x-bibtex;charset=utf-8,'+encodeURIComponent(toBibtex(paper)+'\n')} download={paper.id+'.bib'}>
          {pt?'Baixar citação':'Download citation'} · BibTeX <span aria-hidden="true">↓</span>
        </a>
        {paper.data && <a href={paper.data}>{t.data}</a>}
        {paper.code && <a href={paper.code}>{t.code}</a>}
      </div>
      {paper.id==='pantheon-transition' && <nav className={styles.related} aria-label={pt?'Temas relacionados':'Related topics'}>
        <strong>{pt?'Temas relacionados':'Related topics'}</strong>
        <Link prefetch={false} href={'/'+locale+'/data#atlas'}>{pt?'Atlas de supernovas':'Supernova atlas'} <Arrow/></Link>
        <Link prefetch={false} href={'/'+locale+'/campaigns/pantheon-step'}>{pt?'Campanha Pantheon+':'Pantheon+ campaign'} <Arrow/></Link>
      </nav>}
    </div>
  </li>;
}

export default async function PublicationsPage({params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const papers = getPublications().sort((a, b) => Number(b.topic === 'expansion') - Number(a.topic === 'expansion'));
  return <>
    <img className="publication-imprint" src="/brand/lente-n.svg" alt="NEXO Research Institute" width="350" height="110"/>
    <PageHead title={t.title} lead={locale==='pt'?'Consulte o trabalho original e baixe a referência bibliográfica.':'Read the original work and download its citation.'}/>
    <div className="wrap page-body publication-catalogue">
      <section className="mb-12" aria-labelledby="published">
        <h2 id="published" className="sr-only">{t.published}</h2>
        <ul role="list" className={styles.index}>{papers.map(paper => <Entry key={paper.id} paper={paper} locale={locale}/>)}</ul>
      </section>
    </div>
  </>;
}
