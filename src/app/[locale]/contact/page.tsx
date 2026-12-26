import '@/app/documents.css';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import {PageHead} from '@/components/ui';
import {CopyText} from '@/components/ExploreCollection';
import {getProfile} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {isLocale} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return pageMeta(locale, '/contact', tr(D.contact.title, locale), tr(D.contact.lead, locale));
}

export default async function ContactPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const profile = getProfile();
  const pending = tr(D.who.pending, locale);
  return (
    <>
      <PageHead kicker={tr(D.nav.contact, locale)} title={tr(D.contact.title, locale)} lead={tr(D.contact.lead, locale)} />
      <div className="wrap page-body contact-panel">
        <dl className="card contact-card">
          <div><dt>{profile.name}</dt><dd>{profile.affiliation}</dd></div>
          <div>
            <dt>E-mail</dt>
            <dd>{profile.email ? <a className="text-link" href={`mailto:${profile.email}`}>{profile.email}</a> : <span className="text-muted">{pending}</span>}</dd>
          </div>
          <div>
            <dt>ORCID</dt>
            <dd>{profile.orcid ? <a className="text-link font-mono" href={`https://orcid.org/${profile.orcid}`} rel="noopener noreferrer">{profile.orcid}</a> : <span className="text-muted">{pending}</span>}</dd>
          </div>
          <div>
            <dt>{tr(D.who.profile, locale)}</dt>
            <dd>{profile.profileUrl ? <a className="text-link" href={profile.profileUrl} rel="noopener noreferrer">{profile.profileUrl}</a> : <span className="text-muted">{pending}</span>}</dd>
          </div>
        </dl>
        {profile.email && <CopyText text={profile.email} locale={locale} label={locale==='pt'?'Copiar endereço de e-mail':'Copy email address'}/>}
        {!profile.email && <p className="mt-6 text-muted">{tr(D.contact.none, locale)}</p>}
        <nav className="resource-routes" aria-label={locale==='pt'?'Conhecer o trabalho antes de entrar em contato':'Explore our work before getting in touch'}>
          <Link href={href(locale,'/research')}>{locale==='pt'?'Linhas de investigação':'Research areas'} <span aria-hidden="true">→</span></Link>
          <Link href={href(locale,'/methods')}>{locale==='pt'?'Como trabalhamos':'How we work'} <span aria-hidden="true">→</span></Link>
          <Link href={href(locale,'/results')}>{locale==='pt'?'Resultados e evidências':'Results and evidence'} <span aria-hidden="true">→</span></Link>
        </nav>
      </div>
    </>
  );
}
