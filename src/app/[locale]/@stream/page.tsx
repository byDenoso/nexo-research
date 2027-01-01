import {RecordStream} from '@/components/RecordStream';
import {recordStream} from '@/lib/record-stream';
import {NewResults} from '@/components/NewResults';
import {atlasSrcSet} from '@/lib/atlas-images';
import {BRAND_NAME} from '@/lib/brand';
import {AstroWeek} from '@/components/AstroWeek';
import {counts, fields, week, number} from '@/lib/astro-week';
import {StudyIntro, StudyLink, StudyKicker, StudyHeadline, StudyProvider} from '@/components/StudySelection';
import {Sidereal} from '@/components/Sidereal';
import {FieldStudy} from '@/components/FieldStudy';
import {ProgrammeImage} from '@/components/ProgrammeImage';
import {ObservationIndex} from '@/components/ObservationIndex';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {FigureExport} from '@/components/FigureExport';
import {SimulationGuide} from '@/components/SimulationGuide';
import {CampaignCards} from '@/components/CampaignCards';
import {Arrow} from '@/components/Arrow';
import {ExpansionBookmark} from '@/components/ExpansionBookmark';
import {IMAGE_CREDITS} from '@/lib/campaigns';
import {isLocale, pick, type Locale} from '@/lib/i18n';
import {ReadingSlot, CoverTitle} from '@/components/ReadingFlow';
import {href} from '@/lib/seo';
import styles from '../home.module.css';

const images=['/imagery/distant-orbits.webp','/imagery/two-binaries.svg','abell370-ls','desi-tile'] as const;
const simulations = {total: 10_000, comparable: 6_480, source: 'https://doi.org/10.5281/zenodo.23934478'} as const;
const share = simulations.comparable / simulations.total;

function percent(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {style: 'percent', maximumFractionDigits: 1}).format(value);
}

const {giants,compactRed}=week;
const copy = {
  pt: {
    title: BRAND_NAME,
    mission: 'O NEXO investiga o Universo com dados públicos de telescópios.',
    introduction: {
      tnos: `Buscamos pontos que mudam de posição entre noites. Em ${fields} campos, selecionamos ${counts.tnos} candidatos.`,
      quadruples: `Encontramos ${number(counts.quadruples,'pt')} possíveis sistemas de quatro estrelas ao comparar eclipses e movimentos no céu.`,
      'dusty-giants': `Encontramos sinais de poeira em ${counts['dusty-giants']} de ${number(giants.rapidNoCloseCompanionDetected.sample,'pt')} gigantes rápidas sem companheira próxima detectada.`,
      'compact-red': `Em ${compactRed.firstSample.clusterFields} campos do Webb, ${counts['compact-red']} fontes compactas têm cores que podem indicar galáxias do início do Universo.`,
      desi: 'Usamos dados do DESI e de supernovas para testar se a densidade da energia escura mudou com o tempo.'
    },
    explore: 'Explorar resultados',
    about: 'O NEXO Research Institute é um instituto independente de pesquisa em astronomia, astrofísica e cosmologia fundado e dirigido por Dener Pereira em Barra Mansa, RJ.',
    facts: [['Áreas', 'Astrofísica e cosmologia'], ['Dados', 'CFHT, Gaia, OGLE, JWST, DESI, Planck'], ['Código', 'Python e CAMB'], ['Licenças', 'MIT e CC BY 4.0']],
    shortcutsLabel: 'Explore o NEXO',
    shortcuts: [
      ['Grupo Local', 'Explore a Via Láctea em 3D', '/research/local-group#grupo-local'],
      ['Observatórios', 'Galáxias em 3D e mapas da CMB', '/observatorio#estruturas'],
      ['Ferramentas', 'Códigos e métodos', '/code'],
    ],
    programs: 'Programas de pesquisa',
    tiles: [
      ['Sistema Solar', 'Órbitas distantes e a busca pelo Planeta Nove.', '/campaigns/planet-nine', 'orbits'],
      ['Estrelas', 'Eclipses e órbitas revelam sistemas múltiplos.', '/campaigns/quadruples', 'stars'],
      ['Galáxias', 'Lentes gravitacionais e galáxias distantes do JWST.', '/research/galaxies', 'lens'],
      ['Cosmologia', 'Energia escura, supernovas e a expansão do Universo.', '/research/expansion', 'desi'],
    ],
    campaigns: 'Outras campanhas',
    featured: 'Cosmologia',
    question: 'A calibração das supernovas muda com a distância?',
    finding: 'das simulações sem degrau igualaram ou superaram o sinal observado nas supernovas',
    method: 'Usamos o brilho das supernovas para medir distâncias. Uma mudança na calibração poderia distorcer essas medidas. Testamos 62 divisões da amostra por redshift. O sinal mais forte é compatível com o acaso.',
    sourceLabel: 'Dados e figuras no Zenodo',
    figure: 'Simulações sem degrau de calibração',
    comparable: 'Sinal igual ou maior que nos dados',
    smaller: 'Sinal menor que nos dados',
  },
  en: {
    title: BRAND_NAME,
    mission: 'NEXO studies the Universe using public telescope data.',
    introduction: {
      tnos: `We look for points of light that move from night to night. Across ${fields} fields, we selected ${counts.tnos} candidates.`,
      quadruples: `We found ${number(counts.quadruples,'en')} possible four-star systems by studying eclipses and how stars move across the sky.`,
      'dusty-giants': `We found signs of dust around ${counts['dusty-giants']} of ${number(giants.rapidNoCloseCompanionDetected.sample,'en')} fast-spinning giants with no detected close companion.`,
      'compact-red': `Across ${compactRed.firstSample.clusterFields} Webb fields, ${counts['compact-red']} compact sources have colours that could indicate galaxies from the early Universe.`,
      desi: 'We use DESI and supernova data to test whether the density of dark energy has changed over time.'
    },
    explore: 'Explore results',
    about: 'Dener Pereira founded and directs the NEXO Research Institute, an independent research institute in astronomy, astrophysics and cosmology in Barra Mansa, Brazil.',
    facts: [['Fields', 'Astrophysics and cosmology'], ['Data', 'CFHT, Gaia, OGLE, JWST, DESI, Planck'], ['Code', 'Python and CAMB'], ['Licences', 'MIT and CC BY 4.0']],
    shortcutsLabel: 'Explore NEXO',
    shortcuts: [
      ['Local Group', 'Explore the Milky Way in 3D', '/research/local-group#grupo-local'],
      ['Observatories', '3D galaxies and CMB maps', '/observatorio#estruturas'],
      ['Tools', 'Code and methods', '/code'],
    ],
    programs: 'Research programmes',
    tiles: [
      ['Solar System', 'Distant orbits and the search for Planet Nine.', '/campaigns/planet-nine', 'orbits'],
      ['Stars', 'Eclipses and orbits reveal multiple star systems.', '/campaigns/quadruples', 'stars'],
      ['Galaxies', 'Gravitational lenses and distant JWST galaxies.', '/research/galaxies', 'lens'],
      ['Cosmology', 'Dark energy, supernovae and cosmic expansion.', '/research/expansion', 'desi'],
    ],
    campaigns: 'Other campaigns',
    featured: 'Cosmology',
    question: 'Does supernova calibration change with distance?',
    finding: 'of simulations without a step matched or exceeded the signal seen in the supernova data',
    method: 'We use supernova brightness to measure distances. A shift in calibration could bias those measurements. We tested 62 ways of splitting the sample by redshift. The strongest signal is consistent with chance.',
    sourceLabel: 'Data and figures on Zenodo',
    figure: 'Simulations without a calibration step',
    comparable: 'Signal equal to or above the data',
    smaller: 'Signal below the data',
  },
} as const;

function SimulationShare({locale}: {locale: Locale}) {
  const t = copy[locale];
  // The 50 × 20 matrix shows frequencies, not positions of supernovae.
  // Draw the 1,000 marks as two SVG patterns instead of 1,000 DOM elements.
  const columns = 50, rows = 20, cell = 8;
  const perDot = simulations.total / (columns * rows);
  const dots = simulations.comparable / perDot;
  const splitX = Math.floor(dots / rows) * cell;
  const splitY = dots % rows * cell;
  const width = columns * cell, height = rows * cell;
  const note = locale === 'pt' ? `Cada ponto representa ${perDot} simulações.` : `Each dot represents ${perDot} simulations.`;
  const counts = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en');
  const smaller = simulations.total - simulations.comparable;
  return (
    <SimulationGuide className={styles.figure}>
      <figcaption><strong>{t.figure}</strong> <span>{note}</span></figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${percent(share,locale)}: ${t.comparable}. ${percent(1 - share,locale)}: ${t.smaller}.`}>
        <defs>
          <pattern id="sim-match" width={cell} height={cell} patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="3" fill="currentColor" />
          </pattern>
          <pattern id="sim-other" width={cell} height={cell} patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="2.35" fill="none" stroke="var(--muted)" strokeWidth="1.3" />
          </pattern>
        </defs>
        <path fill="url(#sim-match)" d={`M0 0H${splitX + cell}V${splitY}H${splitX}V${height}H0Z`} />
        <path fill="url(#sim-other)" d={`M${splitX + cell} 0H${width}V${height}H${splitX}V${splitY}h${cell}Z`} />
      </svg>
      <ul className={styles.legend}>
        <li><span /><strong>{percent(share, locale)}</strong> {t.comparable} <b>{counts.format(simulations.comparable)}</b></li>
        <li><span /><strong>{percent(1 - share, locale)}</strong> {t.smaller} <b>{counts.format(smaller)}</b></li>
      </ul>
      <FigureExport analysis="PantheonPlus" figureId="zenodo-23934478" locale={locale} title={'Pantheon+ · '+t.figure} note={t.method} source={simulations.source}
        unit={locale==='pt'?'simulações':'simulations'}
        points={[{label:t.comparable,value:simulations.comparable,selected:true},{label:t.smaller,value:simulations.total-simulations.comparable,second:true}]} />
    </SimulationGuide>
  );
}

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const records=recordStream(locale);
  const t = copy[locale];
  const pt = locale === 'pt';

  return (
    <div className={styles.home} data-stream>
      <ExpansionBookmark locale={locale}/>
      <StudyProvider>
        <section className={styles.hero} data-hero>
          <Sidereal/>
          <div className={`wrap ${styles.heroInner}`}>
            <div className={styles.heroText}>
              <CoverTitle>{t.title}</CoverTitle>
              <div className={styles.edition}><StudyKicker locale={locale}/></div>
              <h2 className={styles.headline}><StudyHeadline locale={locale}/></h2>
              <p className={styles.mission}>{t.mission}</p>
              <p className={styles.introduction}><StudyIntro copy={t.introduction}/></p>
              <div className={styles.actions}>
                <StudyLink locale={locale} className={styles.explore}/>
                <Link data-results-cta href={href(locale, '#latest')} prefetch={false}>
                  {t.explore}
                </Link>
              </div>
            </div>
            <FieldStudy locale={locale}/>
          </div>
        </section>

        <AstroWeek locale={locale}/>
      </StudyProvider>
      <ReadingSlot at="week"/>
      <NewResults locale={locale}/>

      <nav className={`wrap ${styles.shortcuts}`} aria-label={t.shortcutsLabel}>
        {t.shortcuts.map(([kicker, title, path]) => (
          <Link key={path} href={href(locale, path)} prefetch={false}>
            <span className={styles.kicker}>{kicker}</span>
            <strong>{title} <Arrow /></strong>
          </Link>
        ))}
      </nav>

      <section className={`wrap ${styles.block}`} data-atlas-chapter aria-labelledby="programmes">
        <div className={styles.blockIntro} data-reveal>
          <h2 id="programmes">{t.programs}</h2>
          <Link className={styles.archiveLink} href={href(locale,'/research')} prefetch={false}>{pt?'Todas as linhas de pesquisa':'All research areas'} <Arrow/></Link>
        </div>
        <div className={styles.tiles}>
          {t.tiles.map(([title, detail, path, image], index) => (
            <Link key={path} href={href(locale, path)} prefetch={false} className={styles.tile} data-image={image} data-reveal style={{'--i': index} as React.CSSProperties}>
              <ProgrammeImage><img src={images[index]!.startsWith('/')?images[index]:'/imagery/' + images[index]+'.jpg'} loading="lazy" alt=""
                srcSet={images[index]!.startsWith('/')?atlasSrcSet(images[index]!):[400,800].map(w=>'/imagery/responsive/'+images[index]+'-'+w+'.webp '+w+'w').join(', ')}
                sizes="(min-width: 86rem) 19rem, (min-width: 62rem) 23vw, (min-width: 38rem) 45vw, 92vw" /></ProgrammeImage>
              <div>
              <span className={styles.go}><Arrow /></span>
              <strong><span className={styles.kicker} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{title}</strong>
              <span>{detail}</span>
              <small>{['Minor Planet Center','NEXO','Abell 370 · Legacy Surveys DR10','DESI DR1 · DESI Collaboration'][index]}</small>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className={`wrap ${styles.block}`} data-atlas-chapter aria-labelledby="campaigns">
        <div className={styles.blockIntro} data-reveal>
          <h2 id="campaigns">{t.campaigns}</h2>
          <Link className={styles.archiveLink} href={href(locale,'/campaigns')} prefetch={false}>{pt?'Ver todas as campanhas':'View all campaigns'} <Arrow/></Link>
        </div>
        <CampaignCards locale={locale} skipWeekly/>
        <details className={styles.credit}>
          <summary>{pt?'Créditos das imagens':'Image credits'}</summary>
          <p>{pick(IMAGE_CREDITS,locale)}</p>
        </details>
      </section>


      <ReadingSlot at="campaigns"/>
      <section data-atlas-chapter id="featured-result" data-feature-study className={`wrap ${styles.feature}`} aria-labelledby="featured-question">
        <div>
          <p className={styles.kicker}>{t.featured} <span aria-hidden="true">/</span> Pantheon+</p>
          <h2 id="featured-question">{t.question}</h2>
          <p className={styles.method}>{t.method}</p>
          <details className={styles.interpret}>
            <summary>{pt?'Como interpretar os 64,8%?':'What does 64.8% mean?'}</summary>
            <p>{pt?'Em cada simulação sob a hipótese nula, selecionamos o maior sinal entre os 62 cortes. Em 6.480 de 10.000 simulações, esse máximo atingiu ou superou o observado.':'We took the largest signal across all 62 cuts in each null simulation. This maximum matched or exceeded the observed value in 6,480 of 10,000 simulations.'}</p>
          </details>
          <a className={styles.source} href={simulations.source}>{t.sourceLabel} <Arrow out /></a>
        </div>
        <div>
          <p className={styles.stat}><strong>{percent(share, locale)}</strong> {t.finding}.</p>
          <SimulationShare locale={locale} />
        </div>
      </section>

      <ObservationIndex locale={locale}/>
      <ReadingSlot at="observing-title"/>
      <section className={`wrap ${styles.library}`} data-atlas-chapter aria-labelledby="library-heading">
        <div data-reveal>
          <p className={styles.kicker}>{pt?'Ciência aberta':'Open science'}</p>
          <h2 id="library-heading">{pt?'Dados e publicações':'Data and publications'}</h2>
        </div>
        <div>
          {([
            ['/publications',pt?'Publicações':'Publications',pt?'Preprints e artigos':'Preprints and papers'],
            ['/data',pt?'Dados e métodos':'Data and methods',pt?'Catálogo e arquivos de análise':'Catalogue and analysis files'],
            ['/contact',pt?'Colabore com o NEXO':'Work with NEXO',pt?'Contato e colaborações':'Contact and collaborations']
          ] as const).map(([path,title,detail],i)=><Link key={path} href={href(locale,path)} prefetch={false} data-reveal style={{'--i':i} as React.CSSProperties}>
            <strong>{title}</strong><span>{detail}</span><Arrow />
          </Link>)}
        </div>
      </section>
      <ReadingSlot at="library-heading"/>
      <section id="institute" className={`wrap ${styles.about}`}>
        <p data-reveal="left">{t.about} <Link className="text-link" href={href(locale,'/about')} prefetch={false}>{pt?'Instituto':'Institute'} <Arrow/></Link></p>
        <dl>
          {t.facts.map(([term, value], index) => <div key={term} data-reveal style={{'--i': index} as React.CSSProperties}><dt>{term}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>

      <RecordStream initial={records.slice(0,5)} total={records.length} locale={locale}/>
    </div>
  );
}
