import '@/app/documents.css';
import {visualText} from '@/lib/visual-language';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import {ExploreCollection} from '@/components/ExploreCollection';
import {getUpdates} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {fmtDate, isLocale, pick} from '@/lib/i18n';
import {href, pageMeta, SITE_URL} from '@/lib/seo';
import {updateLink} from '@/lib/update-links';

const kinds = {
  campaigns: {pt: 'Campanhas', en: 'Campaigns'},
  catalogue: {pt: 'Catálogo', en: 'Catalogue'},
  software: {pt: 'Software', en: 'Software'},
  site: {pt: 'Site', en: 'Website'}
} as const;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  return isLocale(locale) ? pageMeta(locale, '/updates', tr(D.updates.title, locale), tr(D.updates.lead, locale)) : {};
}

export default async function UpdatesPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const pt = locale === 'pt';
  return <>
    <PageHead kicker={tr(D.nav.updates, locale)} title={tr(D.updates.title, locale)} lead={tr(D.updates.lead, locale)} />
    <div className="wrap page-body inst-page">
      <ExploreCollection locale={locale} label={pt?'Explorar atualizações':'Explore updates'} categories={Object.entries(kinds).map(([id,names])=>({id,label:names[locale]}))}>
      <ol className="inst-log" role="list">
        {getUpdates().map(entry => {
          const url = updateLink(entry.url, locale);
          return (
          <li key={entry.date + entry.title.en} data-explore-item data-explore-category={entry.kind}>
            <p className="inst-label"><time dateTime={entry.date}>{fmtDate(entry.date, locale)}</time> · {kinds[entry.kind][locale]}</p>
            <h2>{visualText(pick(entry.title, locale),locale)}</h2>
            <p>{visualText(pick(entry.body,locale),locale)}</p>{(pick(entry.title,locale)!==visualText(pick(entry.title,locale),locale)||pick(entry.body,locale)!==visualText(pick(entry.body,locale),locale))&&<details><summary>{pt?'Descrição técnica original':'Original technical description'}</summary><p>{pick(entry.title,locale)}</p><p>{pick(entry.body,locale)}</p></details>}
            {url && <p>{url.startsWith(SITE_URL+'/')?
              <Link prefetch={false} className="text-link" href={url.slice(SITE_URL.length)}>{pt?'Ver resultado':'View result'}</Link>:
              <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">{pt?'Fonte':'Source'}</a>}</p>}
          </li>
          );
        })}
      </ol>
      </ExploreCollection>
      <p className="inst-note">{pt ? 'Para acompanhar, assine o ' : 'To follow, subscribe to the '}<a className="text-link" href="/feed.xml">{pt ? 'feed de atualizações' : 'updates feed'}</a>.</p>
      <p className="inst-actions"><Link className="text-link" href={href(locale, '/results')}>{pt ? 'Abrir o catálogo' : 'Open the catalogue'}</Link><Link className="text-link" href={href(locale, '/data')}>{pt ? 'Dados e fontes' : 'Data and sources'}</Link></p>
    </div>
  </>;
}
