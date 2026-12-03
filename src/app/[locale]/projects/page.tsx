import {visualText} from '@/lib/visual-language';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {PageHead} from '@/components/ui';
import {ExploreCollection} from '@/components/ExploreCollection';
import {getProfile, getProjects, getPublications, getResults} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {fmtDate, isLocale, pick} from '@/lib/i18n';
import {href, pageMeta} from '@/lib/seo';
import {pathSlug} from '@/lib/families';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  return pageMeta(locale, '/projects', tr(D.projects.title, locale), tr(D.projects.lead, locale));
}

export default async function ProjectsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const pt = locale === 'pt';
  const results = getResults();
  const publications = getPublications();
  const lead = getProfile().name;
  const projects = getProjects().map(project => {
    const pattern = project.pattern ? new RegExp(project.pattern, 'i') : null;
    const records = results.filter(item => item.lines.includes(project.line) && (!pattern || pattern.test(item.question.en)));
    const updated = records.reduce((max, item) => (item.updatedAt > max ? item.updatedAt : max), '');
    const papers = publications.filter(paper => project.publicationIds?.includes(paper.id));
    return {project, records, papers, updated};
  }).filter(({records, papers}) => records.length > 0 || papers.length > 0)
    .sort((a, b) => b.records.length - a.records.length);
  return (
    <>
      <PageHead kicker={tr(D.nav.projects, locale)} title={tr(D.projects.title, locale)} lead={tr(D.projects.lead, locale)} />
      <div className="wrap page-body inst-page">
        <ExploreCollection locale={locale} label={pt?'Explorar projetos':'Explore projects'} categories={[...new Set(projects.map(({project})=>project.line))].map(id=>({id,label:tr(D.lines.items[id].n,locale)}))}>
        <ul className="inst-projects" role="list">
          {projects.map(({project, records, papers, updated}) => (
            <li key={project.id} id={project.id} data-explore-item data-explore-category={project.line}>
              <p className="inst-label">{tr(D.lines.items[project.line].n, locale)} · {tr(D.projects.state[project.state], locale)}</p>
              <h2>{visualText(pick(project.title, locale),locale)}</h2>
              <p>{visualText(pick(project.summary,locale),locale)}</p>{(pick(project.title,locale)!==visualText(pick(project.title,locale),locale)||pick(project.summary,locale)!==visualText(pick(project.summary,locale),locale))&&<details><summary>{pt?'Descrição técnica original':'Original technical description'}</summary><p>{pick(project.title,locale)}</p><p>{pick(project.summary,locale)}</p></details>}
              <dl>
                <div><dt>{pt ? 'Responsável' : 'Lead'}</dt><dd>{lead}</dd></div>
                {updated && <div><dt>{pt ? 'Último registro' : 'Latest record'}</dt><dd><time dateTime={updated}>{fmtDate(updated, locale)}</time></dd></div>}
              </dl>
              {records.length > 0 && (project.id === 'dark-energy-expansion' ? (
                <div className="mt-4 grid max-w-2xl justify-items-start gap-2" data-project-results>
                  <p>{pt
                    ? 'Os testes variam as compilações de supernovas, o release do DESI e os priors da densidade de matéria e da escala BAO. A retirada de faixas de redshift ou de grupos de traçadores BAO produz efeitos de magnitudes diferentes sobre o ganho de ajuste.'
                    : 'The tests vary the supernova compilations, DESI release, and priors on matter density and the BAO scale. Removing redshift bins or BAO tracer groups changes the fit improvement by different amounts.'}</p>
                  <p><strong>{new Set(records.map(record => record.id)).size} {pt
                    ? 'registros públicos de variantes'
                    : 'public variant records'}</strong>{pt
                    ? ', contados por identificador de teste. Cada registro pode reunir várias exclusões.'
                    : ', counted by test identifier. Each record may cover several exclusions.'}</p>
                  <Link prefetch={false} className="text-link" href={href(locale, '/results')}>
                    {pt ? 'Consultar os testes no catálogo de resultados' : 'Browse the tests in the results catalogue'}
                  </Link>
                </div>
              ) : (
                <details className="mt-4" data-project-results>
                  <summary>{pt ? 'Resultados relacionados' : 'Related results'} ({records.length})</summary>
                  <div className="mt-3 grid justify-items-start gap-2">
                    {records.map(record => <Link key={record.id} prefetch={false} className="text-link"
                      href={href(locale, '/results/' + pathSlug(record, locale))}>{pick(record.question, locale)}</Link>)}
                  </div>
                </details>
              ))}
              {papers.length > 0 && <details className="mt-3" data-project-publications>
                <summary>{pt ? 'Publicações relacionadas' : 'Related publications'} ({papers.length})</summary>
                <div className="mt-3 grid justify-items-start gap-2">
                  {papers.map(paper => <Link key={paper.id} prefetch={false} className="text-link"
                    href={href(locale, '/publications') + '#' + paper.id}>{paper.title}</Link>)}
                </div>
              </details>}
            </li>
          ))}
        </ul>
        </ExploreCollection>
      </div>
    </>
  );
}
