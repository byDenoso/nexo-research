import Link from 'next/link';
import {atlasSrcSet} from '@/lib/atlas-images';
import {CAMPAIGNS} from '@/lib/campaigns';
import {instruments, counts, eclipsing, fields, number, receipts, sources, topics, week, weekDates, weekFile, weekTable, type Topic} from '@/lib/astro-week';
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
        title: pt?'O ponto se moveu. E na noite seguinte?':'The dot moved. What about the next night?',
        finding: pt?
          `A órbita indica onde procurar o ponto em outras imagens. Comparamos as trajetórias com as de objetos conhecidos e selecionamos ${counts.tnos} candidatos a objetos transnetunianos (TNOs) para envio ao Minor Planet Center.`:
          `We looked for the same dot on other nights at the position predicted by its orbit. After cross-checking the tracks against catalogues, we selected ${counts.tnos} trans-Neptunian object (TNO) candidates to report to the Minor Planet Center.`,
        detail: pt?
          `O Minor Planet Center (MPC) recebeu ${receipts} envios para processamento. Dois são do CFHT e já fazem parte dos ${counts.tnos}. Dos cinco enviados com dados da câmera DECam, um corresponde a um objeto já catalogado. O MPC avalia a quem atribuir cada descoberta.`:
          `The Minor Planet Center (MPC) acknowledged ${receipts} submissions for processing. Two from CFHT are already among the ${counts.tnos}. The other five came from DECam. We matched one of those to a catalogued object. The centre determines discovery credit.`,
        caption: pt?`${fields} dos ${tnos.plannedFields} campos previstos no CFHT`:`${fields} of ${tnos.plannedFields} planned CFHT fields`,
        link: pt?'Acompanhar a busca por TNOs':'Explore the TNO search',
      };
    case 'quadruples':
      return {
        title: pt?'Quantas estrelas cabem num ponto de luz?':'How many stars fit in a point of light?',
        finding: pt?
          `Dois ritmos de eclipse podem revelar quatro estrelas. Em ${quadruples.secondSignalInAnotherSurvey} dos ${eclipsing} candidatos com dois ritmos, outro levantamento também detectou o segundo. Para saber se os dois pares formam um único sistema, precisamos testar se a gravidade os mantém juntos.`:
          `Two eclipse rhythms can reveal four stars. Of ${eclipsing} candidates with two rhythms, ${quadruples.secondSignalInAnotherSurvey} showed the second rhythm in another survey. To establish whether the pairs form one system, we need to test whether gravity binds them together.`,
        detail: pt?
          `Na amostra completa, estimamos que cerca de ${quadruples.approximateChanceAlignments} candidatos possam ser alinhamentos ao acaso. A estimativa usa a densidade de estrelas e testes em que deslocamos as posições no céu.`:
          `Across the sample we estimate that about ${quadruples.approximateChanceAlignments} candidates could be chance alignments. We used stellar densities and tests that shift positions on the sky.`,
        caption: pt?'Dois caminhos para identificar quatro estrelas':'Two ways to identify four stars',
        link: pt?'Ver os sistemas quádruplos':'Explore quadruple systems',
      };
    case 'dusty-giants':
      return {
        title: pt?'O que fez essas gigantes girarem tão rápido?':'What spun these giant stars up?',
        finding: pt?
          'Encontramos poeira com muito mais frequência nas gigantes de rotação rápida sem companheira próxima detectada. Uma possibilidade é que a estrela tenha engolido um corpo em órbita e acelerado seu giro.':
          'Dust was much more common around fast-spinning giants with no detected close companion. One possibility is that a giant swallowed an orbiting body and spun up.',
        detail: pt?
          'O contraste aparece nos dados de infravermelho. A origem da poeira continua em aberto. Procuramos sinais de companheiras ocultas e verificamos se a emissão vem da própria estrela ou de uma fonte vizinha.':
          'The contrast appears in infrared data. The origin of the dust is still open. We look for hidden companions and check whether the emission belongs to the star or to a nearby source.',
        caption: pt?'Fração de gigantes com sinais de poeira':'Share of giants with signs of dust',
        link: pt?'Comparar os grupos de gigantes':'Compare the groups of giants',
      };
    case 'compact-red':
      return {
        title: pt?'O que o Webb viu atrás dos aglomerados?':'What did Webb see behind the clusters?',
        finding: pt?
          `Em ${compactRed.firstSample.clusterFields} campos, ${counts[id]} fontes têm cores compatíveis com galáxias do Universo jovem. Em outra região do céu, os mesmos critérios selecionaram mais ${compactRed.additionalSky.candidates}. A distância de cada fonte ainda precisa de confirmação por espectroscopia.`:
          `In ${compactRed.firstSample.clusterFields} fields, ${counts[id]} sources have colours consistent with galaxies in the early Universe. The same criteria selected ${compactRed.additionalSky.candidates} more in a separate area of sky. Each distance still needs spectroscopic confirmation.`,
        detail: pt?
          'Comparamos a contagem com simulações de galáxias próximas e supernovas que imitam essas cores. A maior média prevista depende dos modelos testados. Para desvios para o vermelho a partir de 11, a análise não encontrou um excesso claro.':
          'We compared the count with simulations of nearby galaxies and supernovae that mimic these colours. The largest predicted mean depends on the models tested. At redshifts of 11 and above, we found no clear excess.',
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
      <h2 id="week-findings">{pt?'O que os dados mostram':'What the data show'}</h2>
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
