import {DesiObservatory} from '@/components/DesiObservatory';
import {DesOffsetFigure, DesOffsetLead} from '@/components/DesOffset';
import {HomeFigures} from '@/components/HomeFigures';
import {ChapterNav} from '@/components/ChapterNav';
import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ErositaFigure, erositaId} from '@/components/ErositaFigure';
import {visualText} from '@/lib/visual-language';
import {RedshiftFigure, RedshiftFinding, RedshiftLimit, redshiftSlug} from '@/components/RedshiftFigure';
import {getBuildDate, getResults, getPublications} from '@/lib/data';
import {getFamilies} from '@/lib/families';
import {readResult, selectedIds} from '@/lib/editorial';
import {fmtDate, isLocale} from '@/lib/i18n';
import {goodsSouth} from '@/lib/observations';
import {D, tr} from '@/lib/dict';
import {href} from '@/lib/seo';

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const pt = locale === 'pt';
  const results = getResults();
  const publications = getPublications();
  const buildDate = getBuildDate();
  const stories = selectedIds.slice(1).flatMap(id => {
    const item = results.find(result => result.id === id);
    return item ? [item] : [];
  });

  return (
    <div className="nexo-editorial nx-home">
      <section className="institute-cover" data-observatory aria-labelledby="institute-title">
        <div className="wrap cover-grid">
          <div className="cover-copy">
            <p className="cover-label">{pt ? 'Cosmologia observacional' : 'Observational cosmology'}</p>
            <h1 id="institute-title">{pt ? 'Energia escura e a expansão do Universo' : 'Dark energy and the expansion of the Universe'}</h1>
            <p>{pt ? 'Ao combinar supernovas, a distribuição de galáxias e a luz mais antiga do Universo, investigamos o que determina a taxa de expansão de hoje, H₀.' : 'We combine supernovae, galaxy clustering and the oldest light in the Universe to investigate what determines today’s expansion rate, H₀.'}</p>
            <div className="cover-actions">
              <Link prefetch={false} href={href(locale, '/resultados-abertos')}>{pt ? 'Resultados abertos' : 'Open results'}</Link>
              <Link prefetch={false} href={href(locale, '/results')}>{pt ? 'Explorar resultados' : 'Explore results'} <span aria-hidden="true">→</span></Link>
              <Link prefetch={false} href={href(locale, '/research')}>{pt ? 'Linhas de pesquisa' : 'Research areas'} <span aria-hidden="true">→</span></Link>
            </div>
          </div>
          <DesiObservatory locale={locale} />
        </div>
        <div className="wrap">
          <p className="telemetry" aria-label={pt ? 'Visão geral do NEXO' : 'NEXO overview'}>
            <span><b>{results.length}</b> {pt ? 'registros' : 'records'}</span>
            <span><b>{getFamilies(results).length}</b> {pt ? 'perguntas' : 'questions'}</span>
            <span>{pt ? 'Atualizado em:' : 'Updated:'} <b><time dateTime={buildDate}>{fmtDate(buildDate, locale)}</time></b></span>
            <span>DESI DR2 · DES-SN5YR · Pantheon+ · Euclid · JWST</span>
          </p>
        </div>
      </section>
      <nav aria-label={pt ? 'Investigar no NEXO' : 'Research at NEXO'} className="wrap institute-sections">
        <Link href={href(locale, '/research/expansion')}><strong>{pt ? 'Energia escura e H₀' : 'Dark energy and H₀'}</strong><span>{pt ? 'A linha de pesquisa' : 'The research programme'}</span></Link>
        <Link href={href(locale, '/publications')}><strong>{pt ? 'Publicações' : 'Publications'}</strong><span>{pt ? 'Artigos e manuscritos em avaliação' : 'Articles and manuscripts under review'}</span></Link>
        <Link href={href(locale, '/autor')}><strong>Dener Pereira</strong><span>{pt ? 'Perfil do pesquisador' : 'Researcher profile'}</span></Link>
      </nav>
      <HomeFigures locale={locale} />
      <section className="wrap observatory-call" aria-labelledby="obs-call-title">
        <div>
          <p className="nx-eyebrow">{pt ? 'Observatórios' : 'Observatories'}</p>
          <h2 id="obs-call-title">{pt ? 'Gire o céu do Planck e mova o ponto zero do DES' : 'Rotate the Planck sky and move the DES zero point'}</h2>
        </div>
        <ul role="list">
          <li><Link prefetch={false} href={href(locale, '/observatorio') + '#cmb'}><strong>{pt ? 'Céu de micro-ondas' : 'Microwave sky'}</strong><span>{pt ? 'O mapa SMICA do Planck numa esfera, em coordenadas galácticas.' : 'The Planck SMICA map on a sphere, in galactic coordinates.'}</span></Link></li>
          <li><Link prefetch={false} href={href(locale, '/observatorio') + '#hubble'}><strong>{pt ? 'Diagrama de Hubble' : 'Hubble diagram'}</strong><span>{pt ? 'Compare duas histórias da expansão ao modificar a correção das supernovas do DES.' : 'Compare two expansion histories while changing the DES supernova correction.'}</span></Link></li>
        </ul>
      </section>
      <ChapterNav locale={locale}/>
      <section id="em-foco" className="wrap nx-lead" aria-labelledby="cover-title">
        <div className="nx-lead-copy">
          <DesOffsetLead locale={locale} />
          <div className="nx-actions">
            <Link prefetch={false} className="nx-primary" href={href(locale, '/results/' + redshiftSlug)}>{pt ? 'Ver o efeito das supernovas próximas' : 'See the effect of nearby supernovae'} <span aria-hidden="true">→</span></Link>
            <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/results')}>{pt ? 'Consultar o catálogo' : 'Browse the catalogue'}</Link>
          </div>
        </div>
        <DesOffsetFigure locale={locale} />
        <div className="nx-lead-followup">
          <div className="nx-lead-copy">
            <p className="nx-eyebrow">{pt ? 'O papel das supernovas próximas' : 'The role of nearby supernovae'}</p>
            <p className="nx-deck"><RedshiftFinding locale={locale} /></p>
            <RedshiftLimit locale={locale} />
          </div>
          <RedshiftFigure locale={locale} />
        </div>
      </section>

      <section id="galaxias" className="wrap nx-observation" aria-labelledby="galaxies-title">
        <figure>
          <Image src={goodsSouth.image} fetchPriority="low" width={1400} height={1750} sizes="(min-width: 56rem) 48vw, 92vw" alt={pt ? 'Galáxias de cores e formas diversas no campo GOODS-Sul observado pelo Webb' : 'Galaxies of different colours and shapes in the GOODS-South field observed by Webb'} />
          <figcaption>{pt ? 'Campo GOODS-Sul observado pelo Webb / JADES.' : 'GOODS-South field observed by Webb / JADES.'} <a className="text-link" href={goodsSouth.source}>{goodsSouth.credit}</a></figcaption>
        </figure>
        <div>
          <p className="nx-eyebrow">{pt ? 'Primeiras galáxias' : 'First galaxies'}</p>
          <h2 id="galaxies-title">{pt ? 'Identificação de galáxias distantes' : 'Identifying distant galaxies'}</h2>
          <p>{pt ? 'No campo GOODS-Sul observado pelo Webb, fotometria e espectros ajudam a distinguir candidatas a galáxias distantes de fontes próximas com cores parecidas.' : 'In the GOODS-South field observed by Webb, photometry and spectroscopy help distinguish distant galaxy candidates from nearby sources of similar colour.'}</p>
          <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/research') + '#galaxies'}>{pt ? 'Ver a pesquisa sobre galáxias' : 'Read the galaxy research'}</Link>
        </div>
      </section>

      <section id="perguntas" className="wrap nx-more-research" aria-labelledby="readings-title">
        <div className="section-masthead">
          <h2 id="readings-title">{pt ? 'Resultados em destaque' : 'Selected results'}</h2>
          <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/results')}>{pt ? 'Consultar todos os resultados' : 'Browse all results'}</Link>
        </div>
        <div className="journal-stories">
          {stories.map(item => {
            const story = readResult(item, locale);
            const isErosita = item.id === erositaId;
            return (
              <article key={item.id} className={isErosita ? 'journal-erosita' : undefined}>
                <h3><Link prefetch={false} href={href(locale, '/results/' + item.slug)}>{visualText(story.question,locale)}</Link></h3>
                <p>{visualText(story.finding,locale)}</p>
                {isErosita && <ErositaFigure item={item} locale={locale} />}
                <p className="story-limit">{visualText(story.limit,locale)}</p>
              </article>
            );
          })}
        </div>
      </section>

      {publications.length > 0 && <section className="wrap publication-strip"><h2>{pt ? 'Artigos e manuscritos' : 'Papers and manuscripts'}</h2><ul>{publications.slice(0, 3).map(pub => <li key={pub.id}><time dateTime={pub.date}>{pub.date} · {tr(D.pubState[pub.state], locale)}</time><Link prefetch={false} href={href(locale, '/publications') + '#' + pub.id}>{pub.title}</Link></li>)}</ul></section>}
      <section id="fontes" className="catalogue-chapter" aria-labelledby="access-title">
        <div className="wrap catalogue-note">
          <div>
            <h2 id="access-title">{pt ? 'Dados e métodos' : 'Data and methods'}</h2>
            <div className="inst-actions">
              <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/methods')}>{pt ? 'Consultar o método de avaliação' : 'Read the evaluation method'}</Link>
              <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/data')}>{pt ? 'Ver dados e código' : 'View data and software'}</Link>
              <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/research') + '#expansion'}>{pt ? 'Pesquisa sobre a expansão cósmica' : 'Research on cosmic expansion'}</Link>
              <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/research') + '#probes'}>{pt ? 'Ver sondas cosmológicas' : 'See cosmological probes'}</Link>
              <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/resultado-vivo')}>{pt ? 'Abrir o Resultado Vivo' : 'Open Living Result'}</Link>
            </div>
            <p><a className="text-link" href="https://arxiv.org/abs/2112.03863">{pt ? 'Fonte do catálogo Pantheon+' : 'Pantheon+ catalogue source'} · Scolnic et al. (2022)</a></p>
          </div>
          <dl className="inst-facts">
            <div><dt>{pt ? 'Perguntas científicas' : 'Research questions'}</dt><dd>{getFamilies(results).length}</dd></div>
            <div><dt>{pt ? 'Registros públicos' : 'Public records'}</dt><dd>{results.length}</dd></div>
            <div><dt>{pt ? 'Atualizado em:' : 'Updated:'}</dt><dd><time dateTime={buildDate}>{fmtDate(buildDate, locale)}</time></dd></div>
          </dl>
        </div>
      </section>
    </div>
  );
}
