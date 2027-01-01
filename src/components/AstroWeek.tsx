import Link from 'next/link';
import {atlasSrcSet} from '@/lib/atlas-images';
import {CAMPAIGNS} from '@/lib/campaigns';
import {instruments, counts, eclipsing, fields, number, sources, topics, week, weekDates, weekFile, weekTable, type Topic} from '@/lib/astro-week';
import {type Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';
import {Arrow} from './Arrow';
import {WeekSelector} from './WeekSelector';
import {StudyChart} from './StudyChart';
import styles from './AstroWeek.module.css';

const labels = {
  tnos: ['candidatos além de Netuno', 'candidates beyond Neptune'],
  quadruples: ['possíveis sistemas quádruplos', 'candidate quadruple systems'],
  'dusty-giants': ['gigantes com rotação rápida e poeira', 'dusty, fast-spinning giants'],
  'compact-red': ['fontes vermelhas compactas', 'compact red sources']
};
const studyUrl = (locale: Locale, id: Topic) => href(locale, '/campaigns/'+id);

function notes(locale: Locale, id: Topic) {
  const pt = locale === 'pt';
  const {tnos, quadruples, compactRed} = week;
  switch (id) {
    case 'tnos':
      return {
        title: pt?'Órbitas no arquivo do CFHT':'Orbits in the CFHT archive',
        finding: pt?
          `Após o ajuste orbital e o cruzamento com o catálogo, selecionamos ${counts.tnos} candidatos a objetos transnetunianos (TNOs) em ${fields} campos.`:
          `Orbital fits and catalogue matching yielded ${counts.tnos} trans-Neptunian object (TNO) candidates across ${fields} fields.`,
        detail: pt?
          `Os dois envios do CFHT ao MPC pertencem à seleção de ${counts.tnos}. Dos cinco enviados com a DECam, um corresponde a um objeto catalogado.`:
          `Both CFHT submissions to the MPC belong to the ${counts.tnos} candidates. One of the five DECam submissions matched a catalogued object.`,
        caption: pt?`${fields} dos ${tnos.plannedFields} campos previstos no CFHT`:`${fields} of ${tnos.plannedFields} planned CFHT fields`,
        link: pt?'Acompanhar a busca por TNOs':'Explore the TNO search',
      };
    case 'quadruples':
      return {
        title: pt?'Dois períodos de eclipse':'Two eclipse periods',
        finding: pt?
          `Outro levantamento recuperou o segundo período em ${quadruples.secondSignalInAnotherSurvey} dos ${eclipsing} candidatos com dois pares eclipsantes.`:
          `A second survey recovered the second period in ${quadruples.secondSignalInAnotherSurvey} of the ${eclipsing} candidates with two sets of eclipses.`,
        detail: pt?
          `A densidade estelar local e os testes com posições deslocadas indicam cerca de ${quadruples.approximateChanceAlignments} alinhamentos fortuitos na amostra total.`:
          `Local stellar densities and position offsets indicate about ${quadruples.approximateChanceAlignments} chance alignments in the full sample.`,
        caption: pt?'Seleção de sistemas quádruplos':'Quadruple system selection',
        link: pt?'Ver os sistemas quádruplos':'Explore quadruple systems',
      };
    case 'dusty-giants':
      return {
        title: pt?'Excesso infravermelho e rotação':'Infrared excess and rotation',
        finding: pt?
          `A fração de gigantes rápidas com poeira foi de 3,86% no grupo sem companheira próxima detectada e de 0,09% nas binárias próximas.`:
          `The fraction of dusty rapid rotators was 3.86% in the group without a detected close companion and 0.09% in close binaries.`,
        detail: pt?
          `A amostra de controle contém quatro gigantes com excesso infravermelho em 3.068 estrelas. A origem da poeira segue em investigação.`:
          `The control sample contains four giants with infrared excess among 3,068 stars. The origin of the dust remains open.`,
        caption: pt?'Fração de gigantes com sinais de poeira':'Share of giants with signs of dust',
        link: pt?'Comparar os grupos de gigantes':'Compare the groups of giants',
      };
    case 'compact-red':
      return {
        title: pt?'Seleção fotométrica em z > 7':'Photometric selection at z > 7',
        finding: pt?
          `Em ${compactRed.firstSample.clusterFields} campos de aglomerados, o JWST selecionou ${counts[id]} fontes compactas vermelhas. Os mesmos cortes selecionaram ${compactRed.additionalSky.candidates} em uma área independente.`:
          `The JWST sample contains ${counts[id]} compact red sources in ${compactRed.firstSample.clusterFields} cluster fields. The same cuts yielded ${compactRed.additionalSky.candidates} in a separate area.`,
        detail: pt?
          `Simulamos contaminação por galáxias de baixo redshift e supernovas. Em z ≥ 11, a contagem é compatível com os modelos de contaminação.`:
          `We simulated contamination by low-redshift galaxies and supernovae. At z ≥ 11, the counts are consistent with contamination models.`,
        caption: pt?'Fontes selecionadas e falsos positivos previstos':'Selected sources and predicted false positives',
        link: pt?'Examinar as fontes do Webb':'Examine the Webb sources',
      };
  }
}

function Metric({id,locale}:{id:Topic;locale:Locale}) {
  return <>
    <span className={styles.instrument}>{instruments[id]}</span>
    <strong>{number(counts[id],locale)}</strong>
    <span className={styles.meaning}>{labels[id][locale==='pt'?0:1]}</span>
  </>;
}

type Props = {locale:Locale};

function StudyIndex({locale}:Props) {
  const pt=locale==='pt';
  const {compactRed,giants,quadruples,tnos}=week;
  const context={
    tnos:pt?`${fields} dos ${tnos.plannedFields} campos previstos já foram analisados.`:`We have examined ${fields} of ${tnos.plannedFields} fields.`,
    quadruples:pt?`${eclipsing} sistemas com dois pares eclipsantes e ${quadruples.widePairs} pares largos.`:`${eclipsing} systems with two eclipsing pairs and ${quadruples.widePairs} wide pairs.`,
    'dusty-giants':pt?`Amostra de ${number(giants.rapidNoCloseCompanionDetected.sample,locale)} gigantes sem companheira próxima detectada.`:`From ${number(giants.rapidNoCloseCompanionDetected.sample,locale)} giants with no detected close companion.`,
    'compact-red':pt?`${compactRed.firstSample.clusterFields} campos do Webb. Mais ${compactRed.additionalSky.candidates} fontes em outra região do céu.`:`${compactRed.firstSample.clusterFields} Webb fields. A separate area yielded ${compactRed.additionalSky.candidates} more sources.`,
  };
  return <div className={styles.index}>
    {topics.map(id=>{
      const campaign=CAMPAIGNS.find(row=>row.id===id)!;
      return <Link key={id} href={studyUrl(locale,id)} prefetch={false}>
        <img src={campaign.image} srcSet={atlasSrcSet(campaign.image)} sizes="(max-width: 36rem) 72px, 105px"
          alt="" loading="lazy" width="105" height="68"/>
        <Metric id={id} locale={locale}/>
        <span className={styles.context}>{context[id]}</span>
        <Arrow/>
      </Link>;
    })}
  </div>;
}

export function AstroWeek({locale,compact=false}:{compact?:boolean} & Props) {
  const pt = locale==='pt';
  return <section id="week" aria-labelledby="week-heading" className={styles.week+' '+(compact?styles.compact:'wrap')} data-atlas-chapter>
    <div className={styles.mast}>
      <h2 id="week-heading">{compact ? (pt?'Astrofísica da semana':'This week in astrophysics') : (pt?'Resultados da semana':'This week’s results')}</h2>
      <span>{weekDates[locale]}</span>
    </div>
    {compact ? <StudyIndex locale={locale}/> : <WeekSelector locale={locale} entries={topics.map(id=>{
      const n=notes(locale,id);
      return {id,url:studyUrl(locale,id),label:<><Metric id={id} locale={locale}/>
        <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m4 7 6 6 6-6"/>
        </svg></>,
        panel:<>
          <div className={styles.story}>
            <h3>{n.title}</h3>
            <p>{n.finding}</p>
            <Link prefetch={false} href={studyUrl(locale,id)}>{n.link} <Arrow/></Link>
            {id==='tnos' && <Link className={styles.orbitLink} prefetch={false} href={studyUrl(locale,id)+'#orbital-lab'}>
              {pt?'Comparar órbitas dos planetas':'Compare planetary orbits'} <Arrow/>
            </Link>}
          </div>
          <StudyChart key={id} id={id} locale={locale} title={n.caption}/>
        </>
      };
    })}/>}
  </section>;
}

export function Findings({id,locale}:{id: Topic} & Props) {
  const n=notes(locale,id);
  const pt=locale==='pt';
  return <section className={styles.finding} aria-labelledby="week-findings">
    <div>
      <p className={styles.date}>{weekDates[locale]}</p>
      <h2 id="week-findings">{pt?'Resultados':'Results'}</h2>
      <p>{n.finding}</p>
      <p>{n.detail}</p>
    </div>
    <div>
      <StudyChart key={id} id={id} locale={locale} title={n.caption}/>
      <div className={styles.links}>
        <a href={weekTable} download>{pt?'Baixar tabela (CSV)':'Download table (CSV)'} <span aria-hidden="true">↓</span></a>
        <a href={weekFile} download>{pt?'Baixar contagens (JSON)':'Download counts (JSON)'} <span aria-hidden="true">↓</span></a>
        {sources[id].map(([label,url])=><a key={url} href={url}>{label} <Arrow out/></a>)}
      </div>
    </div>
  </section>;
}
