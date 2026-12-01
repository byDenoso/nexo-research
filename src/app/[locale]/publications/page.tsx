import Link from 'next/link';
import {notFound} from 'next/navigation';
import {BibtexButton} from '@/components/Bibtex';
import {ExploreCollection} from '@/components/ExploreCollection';
import {EmptyState, PageHead} from '@/components/ui';
import {getPublications, getResults, getDossier, toBibtex} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {isLocale, pick} from '@/lib/i18n';
import {SITE_URL, href, pageMeta} from '@/lib/seo';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return pageMeta(locale, '/publications', tr(D.pubs.title, locale), tr(D.pubs.lead, locale));
}

export default async function PublicationsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const publications = getPublications();
  const pt = locale === 'pt';
  const references = new Map<string, string>();
  for (const record of getResults()) {
    for (const dataset of getDossier(record.id)?.datasets ?? []) {
      if (dataset.reference?.url) references.set(dataset.reference.url, dataset.reference.label);
    }
  }
  const jsonLd = publications.map(pub => ({
    '@context': 'https://schema.org', '@type': 'ScholarlyArticle', headline: pub.title, author: pub.authors.map(name => ({'@type': 'Person', name})),
    ...(['PUBLISHED','PREPRINT'].includes(pub.state) ? {datePublished: pub.date} : {}), abstract: pick(pub.abstract, locale), url: `${SITE_URL}/${locale}/publications#${pub.id}`,
    ...(pub.doi ? {sameAs: [`https://doi.org/${pub.doi}`]} : {})
  }));
  return (
    <>
      <PageHead kicker={tr(D.nav.publications, locale)} title={tr(D.pubs.title, locale)} lead={tr(D.pubs.lead, locale)} />
      <div className="wrap page-body">
        {publications.length === 0 ? (
          <EmptyState message={tr(D.pubs.empty, locale)} action={<Link href={href(locale, '/results')} className="btn arrow-link">{tr(D.cta.results, locale)}</Link>} />
        ) : (
          <ExploreCollection locale={locale} label={pt?'Explorar publicações':'Explore publications'} categories={[...new Set(publications.map(pub=>pub.state))].map(id=>({id,label:tr(D.pubState[id],locale)}))}>
          <ul className="bibliography">
            {publications.map(pub => (
              <li key={pub.id} id={pub.id} className="scroll-mt-24" data-explore-item data-explore-category={pub.state}>
                <p className="font-mono text-xs text-muted">{pub.editorialStage ? pick(pub.editorialStage, locale) : tr(D.pubState[pub.state], locale)} · {pub.date}{pub.venue ? ` · ${pub.venue}` : ''}</p>
                <h2 className="mt-2 text-xl font-semibold">{pub.title}</h2>
                <p className="mt-1 text-sm text-muted">{pub.authors.join(', ')}</p>
                <details className="mt-3"><summary>{pt?'Sobre o estudo':'About the study'}</summary><p className="mt-3">{pick(pub.abstract, locale)}</p></details>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                  {pub.doi && <a className="text-accent underline underline-offset-4" href={`https://doi.org/${pub.doi}`} rel="noopener noreferrer">DOI</a>}
                  {pub.arxiv && <a className="text-accent underline underline-offset-4" href={`https://arxiv.org/abs/${pub.arxiv}`} rel="noopener noreferrer">arXiv</a>}
                  {pub.pdf && <a className="text-accent underline underline-offset-4" href={pub.pdf} rel="noopener noreferrer">{tr(D.pubs.pdf, locale)}</a>}
                  {pub.code && <a className="text-link" href={pub.code}>{pt ? 'Código' : 'Code'}</a>}
                  {pub.data && <a className="text-link" href={pub.data}>{pt ? 'Dados' : 'Data'}</a>}
                  <BibtexButton bibtex={toBibtex(pub)} label={tr(D.pubs.bibtex, locale)} done={tr(D.pubs.copied, locale)} />
                </div>
              </li>
            ))}
          </ul>
          </ExploreCollection>
        )}
        {references.size > 0 && <section className="external-references"><header><h2>{pt ? 'Referências dos dados' : 'Data references'}</h2><p>{pt ? 'Trabalhos externos citados como referências nos registros de reprodução.' : 'External papers cited in the reproducibility records.'}</p></header><ExploreCollection locale={locale} label={pt?'Encontrar fonte científica':'Find a scientific source'}><ul>{Array.from(references, ([url, label]) => <li key={url} data-explore-item><a href={url}>{label} <span aria-hidden="true">↗</span></a></li>)}</ul></ExploreCollection></section>}
      </div>
      {jsonLd.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}} />}
    </>
  );
}
