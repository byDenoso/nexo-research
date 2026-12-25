import type {Locale} from '@/lib/i18n';
import {eclipsing, fields, number, receipts, week, type Topic} from '@/lib/astro-week';
import styles from './AstroWeek.module.css';

// Each dot is a count. Its position carries no information about the sky.
function CountGrid({id,count,columns,outline=false}:{id:string;count:number;columns:number;outline?:boolean}) {
  const width=columns*10, height=Math.ceil(count/columns)*10;
  const full=Math.floor(count/columns)*10, tail=count%columns*10;
  return <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" width="100%">
    <defs>
      <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="5" cy="5" r="3" fill={outline?'none':'currentColor'} stroke={outline?'currentColor':'none'} strokeWidth="1.5"/>
      </pattern>
    </defs>
    <path d={`M0 0H${width}V${full}H${tail}V${height}H0Z`} fill={`url(#${id})`}/>
  </svg>;
}

function Bar({label,amount,width,model=false}:{label:string;amount:string;width:number;model?:boolean}){
  return <div className={styles.row}>
    <div><span>{label}</span><strong>{amount}</strong></div>
    <div className={styles.track} aria-hidden="true"><span data-model={model||undefined} style={{width:width+'%'}}/></div>
  </div>;
}

export function StudyChart({id,locale,title}:{id: Topic; locale: Locale; title:string}){
  const pt=locale==='pt';
  const fmt=(value:number,places=0)=>number(value,locale,places);
  const {tnos,quadruples,giants,compactRed}=week;
  const regions=quadruples.twoEclipsingPairs;
  const coverage=100*fields/tnos.plannedFields;
  const samples=[
    {label:pt?'Rápidas sem companheira próxima detectada':'Fast, no close companion detected', ...giants.rapidNoCloseCompanionDetected},
    {label:pt?'Rápidas em binária próxima':'Fast, in a close binary', ...giants.rapidCloseBinary},
    {label:pt?'Gigantes de comparação':'Comparison giants', ...giants.comparisonGiants}
  ];
  return <div className={styles.chart} role="group" aria-label={title}>
    <h3>{title}</h3>
    {id==='tnos' && <>
      <div className={styles.progress}>
        <div className={styles.track} aria-hidden="true"><span style={{width:coverage+'%'}}/></div>
        <b>{fmt(coverage,1)}%</b>
      </div>
      <div className={styles.stages}>
        {tnos.stages.map((stage,i)=><div key={stage.fields}>
          <span>{pt?'Etapa':'Stage'} {i+1}</span>
          <div className={styles.dots}><CountGrid id={id+"-dots-"+i} count={stage.selected} columns={10}/></div>
          <b>{stage.selected} {pt?'candidatos':'candidates'}</b>
          <small>{stage.fields} {pt?'campos':'fields'}</small>
        </div>)}
      </div>
      <p>{pt?`Cada ponto representa um candidato do CFHT. Dos ${receipts} envios recebidos pelo Minor Planet Center, ${tnos.mpc.cfht} estão nesta seleção e ${tnos.mpc.decam} vieram da câmera DECam.`:
        `Each dot marks a CFHT candidate. Of the ${receipts} submissions received by the Minor Planet Center, ${tnos.mpc.cfht} are in this selection and ${tnos.mpc.decam} came from DECam.`}</p>
    </>}
    {id==='quadruples' && <>
      <div className={styles.groups}>
        {[eclipsing,quadruples.widePairs].map((n,i)=><div key={i}>
          <div className={styles.dots}><CountGrid id={id+"-dots-"+i} count={n} columns={40} outline={i===1}/></div>
          <b>{fmt(n)} {i===0?(pt?'com dois pares eclipsantes':'with two eclipsing pairs'):(pt?'pares largos':'wide pairs')}</b>
        </div>)}
      </div>
      <p>{pt?`Dos ${eclipsing} com dois pares eclipsantes, ${regions.galacticBulge} ficam no bojo da Via Láctea, ${regions.largeMagellanicCloud} na Grande Nuvem de Magalhães e ${regions.smallMagellanicCloud} na Pequena.`:
        `Of the ${eclipsing} with two eclipsing pairs, ${regions.galacticBulge} are in the Galactic bulge, ${regions.largeMagellanicCloud} in the Large Magellanic Cloud and ${regions.smallMagellanicCloud} in the Small Magellanic Cloud.`}</p>
    </>}
    {id==='dusty-giants' && <>
      {samples.map(({label,dust,sample})=><Bar key={label} label={label}
        amount={`${dust}/${fmt(sample)} · ${fmt(dust/sample*100,2)}%`} width={dust/sample*100/4*100}/>)}
      <p>{pt?'Mesma escala de 0 a 4% nos três grupos. A fração compara as estrelas com poeira ao total de cada grupo.':'All three groups use a 0–4% scale. Fractions give the number of dusty stars over each group’s total.'}</p>
    </>}
    {id==='compact-red' && <>
      {[compactRed.firstSample,compactRed.additionalSky].map((s,i)=><div className={styles.sample} key={i}>
        <h4>{i===0?(pt?'Amostra inicial':'Initial sample'):(pt?'Outra região do céu':'Additional sky')} · {fmt(s.squareArcmin,i===0?2:1)} arcmin²</h4>
        <Bar label={pt?'Candidatas':'Candidates'} amount={fmt(s.candidates)} width={100*s.candidates/compactRed.firstSample.candidates}/>
        <Bar label={pt?'Falsos positivos, média máxima':'False positives, highest mean'} amount={fmt(s.upperModelMean,2)} width={100*s.upperModelMean/compactRed.firstSample.candidates} model/>
      </div>)}
      <p>{pt?'Cada área foi analisada separadamente. As barras listradas mostram a maior média entre os modelos testados.':'Each area was analysed separately. Stripes show the largest mean across the models tested.'}</p>
    </>}
  </div>;
}
