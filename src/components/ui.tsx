import Link from 'next/link';
import type {ReactNode} from 'react';
import {D, tr} from '@/lib/dict';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';
import type {Status} from '@/lib/schemas';
import {CatalogueTitle, catalogueTitleTransition} from './CatalogueTitle';

export type ResultCardData = {
  slug: string;
  id: string;
  title: string;
  excerpt: string;
  status: Status;
  updated: string;
};

export function PageHead({kicker, title, lead}: {kicker?: string; title: string; lead?: string}) {
  return (
    <header className="page-head section-intro">
      <div className="wrap page-head-inner">
        {kicker && kicker !== title && <p className="kicker">{kicker}</p>}
        <h1>{title}</h1>
        {lead && <p className="page-lead">{lead}</p>}
      </div>
    </header>
  );
}

export function Section({id, title, lead, children, action}: {id?: string; title: string; lead?: string; children: ReactNode; action?: ReactNode}) {
  return (
    <section id={id} className="wrap page-section" aria-labelledby={id ? `${id}-h` : undefined}>
      <div className="section-heading">
        <div>
          <h2 id={id ? `${id}-h` : undefined}>{title}</h2>
          {lead && <p>{lead}</p>}
        </div>
        {action}
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}

export function EmptyState({message, action}: {message: string; action?: ReactNode}) {
  return (
    <div className="card empty-state">
      <p>{message}</p>
      {action}
    </div>
  );
}

export function ResultCard({item, locale}: {item: ResultCardData; locale: Locale}) {
  return (
    <article className="card result-card">
      {item.id && <div className="result-card-meta">
        <span>{locale === 'pt' ? 'Registro científico' : 'Research record'}</span>
      </div>}
      <h3>
        <Link href={href(locale, `/results/${item.slug}`)} prefetch={false}>{item.title}</Link>
      </h3>
      <p className="result-card-excerpt line-clamp-4">{item.excerpt}</p>
      <p className="result-card-date">{tr(D.results.updated, locale)} {item.updated}</p>
    </article>
  );
}

export function FamilyCard({item, locale}: {item: {slug: string; title: string; technicalTitle?:string; description: string; finding?: string; negative?: boolean; statuses?: Status[]; recordCount: number; updated: string; surveys?: string[]}; locale: Locale}) {
  return (
    <article className="card result-card family-card">
      <div className="result-card-meta">
        <span>{item.recordCount} {locale === 'pt' ? (item.recordCount === 1 ? 'registro' : 'registros') : (item.recordCount === 1 ? 'record' : 'records')}</span>
      </div>
      <h3>
        <CatalogueTitle slug={item.slug}>
          <Link href={href(locale, '/results/families/' + item.slug)} prefetch={false} transitionTypes={[catalogueTitleTransition]}>{item.title}</Link>
        </CatalogueTitle>
      </h3>
      <p className="family-context">{item.surveys?.length ? (locale==='pt'?'Observações mencionadas: ':'Observations mentioned: ')+item.surveys.join(' · ') : locale==='pt'?'Explore os testes e as condições da análise.':'Explore the tests and analysis conditions.'}</p>
      <details className="nx-catalogue-detail"><summary>{locale==='pt'?'Contexto científico':'Scientific context'}</summary>{item.technicalTitle!==item.title && <p>{item.technicalTitle}</p>}<p>{item.description}</p>{item.finding && <p className="family-finding"><strong>{locale === 'pt' ? 'Uma execução documentada' : 'One documented run'}</strong>{item.finding}</p>}</details>
      <p className="result-card-date">{locale === 'pt' ? 'Último registro' : 'Latest record'}: {item.updated}</p>
    </article>
  );
}
