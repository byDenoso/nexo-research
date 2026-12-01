import Link from 'next/link';
import {ExpansionReading} from '@/components/ExpansionReading';
import {notFound} from 'next/navigation';
import {getPublications, getProjects, getResults} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {isLocale, pick} from '@/lib/i18n';
import {LINES, line as researchLine} from '@/lib/schemas';
import {href, pageMeta} from '@/lib/seo';
import {pathSlug} from '@/lib/families';

type Props = {params: Promise<{locale: string; line: string}>};
export const dynamicParams = false;
export const generateStaticParams = () => LINES.map(line => ({line}));

async function areaDetails(props: Props) {
  const {locale, line} = await props.params;
  const area = researchLine.safeParse(line);
  if (!isLocale(locale) || !area.success) notFound();
  const copy = D.lines.items[area.data];
  return {locale, line: area.data, title: tr(copy.n, locale), lead: tr(copy.d, locale)};
}

export async function generateMetadata(props: Props) {
  const {locale, line, title, lead} = await areaDetails(props);
  return pageMeta(locale, '/research/' + line, title, lead);
}

export default async function AreaPage(props: Props) {
  const {locale, line, title, lead} = await areaDetails(props);
  const pt = locale === 'pt';
  const projects = getProjects().filter(p => p.line === line);
  const papers = getPublications().filter(p => p.topic === line);
  const records = getResults().filter(r => r.lines.includes(line)).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);
  const chapters = [
    {id:'questions', label:pt ? 'Perguntas' : 'Questions', show:projects.length > 0},
    {id:'calibration', label:pt ? 'Calibração' : 'Calibration', show:line === 'expansion'},
    {id:'papers', label:pt ? 'Artigos' : 'Papers', show:papers.length > 0},
    {id:'analyses', label:pt ? 'Análises' : 'Analyses', show:records.length > 0}
  ].filter(chapter => chapter.show);
  return <article className="wrap institute-page research-story">
    <header><Link className="institute-kicker" href={href(locale, '/research')}>{pt ? 'Linhas de pesquisa' : 'Research areas'}</Link>
      <h1>{title}</h1><p className="institute-intro">{lead}</p></header>
    {chapters.length > 1 && <nav className="research-story-index" aria-label={pt ? 'Nesta linha de pesquisa' : 'In this research area'}>
      {chapters.map(chapter => <a href={'#' + chapter.id} key={chapter.id}>{chapter.label}</a>)}
    </nav>}
    {projects.length > 0 && <section id="questions"><h2>{pt ? 'Perguntas em estudo' : 'Questions under study'}</h2>
      {projects.map(project => <div className="institute-entry" key={project.id}><h3>{pick(project.title, locale)}</h3><p>{pick(project.summary, locale)}</p></div>)}</section>}
    {line === 'expansion' && <section id="calibration" className="instrument-link"><h2>{pt ? 'O efeito da calibração' : 'The effect of calibration'}</h2>
      <p>{pt ? 'Explore como a escala de brilho das supernovas muda a comparação entre modelos e a fração de matéria inferida.' : 'Explore how the supernova brightness scale changes the comparison between models and the inferred matter fraction.'}</p>
      <p>{pt ? 'Os três passos usam ajustes das mesmas supernovas, das oscilações acústicas de bárions e da radiação cósmica de fundo. O ganho compara cada modelo ao ΛCDM. CPL descreve energia escura variável e EDE uma contribuição de energia escura primordial.' : 'The three steps use fits to the same supernovae, baryon acoustic oscillations and cosmic microwave background. Each gain compares a model to ΛCDM. CPL describes evolving dark energy and EDE an early dark energy component.'}</p>
      <ExpansionReading locale={locale}/>
      <Link href={href(locale, '/resultados-abertos')}>{pt ? 'Abrir os gráficos' : 'Open the charts'}</Link></section>}
    {papers.length > 0 && <section id="papers"><h2>{pt ? 'Artigos' : 'Papers'}</h2><ul>{papers.map(p => <li key={p.id}><Link href={href(locale, '/publications#' + p.id)}>{p.title}</Link></li>)}</ul></section>}
    {records.length > 0 && <section id="analyses"><h2>{pt ? 'Análises recentes' : 'Recent analyses'}</h2><ul>{records.map(r => <li key={r.id}><Link href={href(locale, '/results/' + pathSlug(r, locale))}>{pick(r.question, locale)}</Link></li>)}</ul></section>}
  </article>;
}
