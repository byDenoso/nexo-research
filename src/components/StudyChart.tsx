'use client';

import {useEffect, useRef, useState, type CSSProperties} from 'react';
import type {Locale} from '@/lib/i18n';
import {counts, eclipsing, fields, number, receipts, week, type Topic} from '@/lib/astro-week';
import styles from './AstroWeek.module.css';

// Each dot is a count. Its position carries no information about the sky.
// Split the fill into rows so the reveal can advance without moving any marks.
function CountGrid({id,count,columns,outline=false}:{id:string;count:number;columns:number;outline?:boolean}) {
  const rows=Math.ceil(count/columns);
  return <svg viewBox={`0 0 ${columns*10} ${rows*10}`} aria-hidden="true" width="100%">
    <defs>
      <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="5" cy="5" r="3" fill={outline?'none':'currentColor'} stroke={outline?'currentColor':'none'} strokeWidth="1.5"/>
      </pattern>
    </defs>
    {Array.from({length:rows},(_,i)=><path key={i} style={{'--plot-delay':i*32+'ms'} as CSSProperties}
      d={`M0 ${i*10}H${Math.min(columns,count-i*columns)*10}v10H0Z`} fill={`url(#${id})`}/>)}
  </svg>;
}

function Bar({label,amount,width,model=false}:{label:string;amount:string;width:number;model?:boolean}){
  return <span className={styles.row}>
    <span><span>{label}</span><b>{amount}</b></span>
    <span className={styles.track} aria-hidden="true"><span data-model={model||undefined} style={{width:width+'%'}}/></span>
  </span>;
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
  const areas=[compactRed.firstSample,compactRed.additionalSky];
  const groups=[eclipsing,quadruples.widePairs];
  const [active,select]=useState(0);
  const chart=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const element=chart.current!;
    const observer=new IntersectionObserver(([entry])=>{
      if(entry?.isIntersecting){
        element.dataset.shown='';
        observer.disconnect();
      }
    },{threshold:.15});
    observer.observe(element);
    return ()=>observer.disconnect();
  },[id]);

  function mark(i:number){
    return {type:'button' as const, 'aria-pressed':active===i,'data-reading':i,
      onPointerEnter:()=>select(i),onFocus:()=>select(i),onClick:()=>select(i)};
  }

  function reading(){
    if(id==='tnos'||id==='quadruples'){
      const count=id==='tnos'?tnos.stages[active]!.selected:groups[active]!;
      const pct=count/counts[id]*100;
      return <>
        <svg width="32" height="32" viewBox="0 0 36 36" aria-hidden="true" fill="none" strokeWidth="3">
          <circle cx="18" cy="18" r="15" stroke="var(--line)"/>
          <circle cx="18" cy="18" r="15" stroke="currentColor" transform="rotate(-90 18 18)"
            pathLength="100" strokeDasharray="100" strokeDashoffset={100-pct}/>
        </svg>
        <b>{fmt(pct,1)}%</b>{' '}
        <span>{pt?`dos ${fmt(counts[id])} candidatos`:`of ${fmt(counts[id])} candidates`}</span>
      </>;
    }
    if(id==='dusty-giants'){
      const {dust,sample}=samples[active]!;
      return <><b>{fmt(1000*dust/sample,1)}</b>{' '}
        <span>{pt?'com poeira a cada mil gigantes do grupo':'with dust per thousand giants in this group'}</span></>;
    }
    const {candidates,squareArcmin}=areas[active]!;
    return <><b>{fmt(100*candidates/squareArcmin,2)}</b>{' '}
      <span>{pt?'candidatas por 100 arcmin² nessa área':'candidates per 100 arcmin² in this area'}</span></>;
  }

  return <div ref={chart} className={styles.chart} role="group" aria-label={title} data-chart={id}>
    <h3>{title}</h3>
    {id==='tnos' && <>
      <div className={styles.progress}>
        <div className={styles.track} aria-hidden="true"><span style={{width:coverage+'%'}}/></div>
        <b>{fmt(coverage,1)}%</b>
      </div>
      <div className={styles.stages}>
        {tnos.stages.map((stage,i)=><button key={stage.fields} {...mark(i)}>
          <span>{pt?'Etapa':'Stage'} {i+1}</span>
          <span className={styles.dots}><CountGrid id={id+"-dots-"+i} count={stage.selected} columns={10}/></span>
          <b>{stage.selected} {pt?'candidatos':'candidates'}</b>
          <small>{stage.fields} {pt?'campos':'fields'}</small>
        </button>)}
      </div>
    </>}
    {id==='quadruples' && <div className={styles.groups}>
      {groups.map((n,i)=><button key={i} {...mark(i)}>
        <span className={styles.dots}><CountGrid id={id+"-dots-"+i} count={n} columns={40} outline={i===1}/></span>
        <b>{fmt(n)} {i===0?(pt?'com dois pares eclipsantes':'with two eclipsing pairs'):(pt?'pares largos':'wide pairs')}</b>
      </button>)}
    </div>}
    {id==='dusty-giants' && samples.map(({label,dust,sample},i)=><button key={label} {...mark(i)}>
      <Bar label={label} amount={`${dust}/${fmt(sample)} · ${fmt(dust/sample*100,2)}%`} width={dust/sample*100/4*100}/>
    </button>)}
    {id==='compact-red' && areas.map((s,i)=><button className={styles.sample} key={i} {...mark(i)}>
      <span>{i===0?(pt?'Amostra inicial':'Initial sample'):(pt?'Outra região do céu':'Additional sky')} · {fmt(s.squareArcmin,i===0?2:1)} arcmin²</span>
      <Bar label={pt?'Candidatas':'Candidates'} amount={fmt(s.candidates)} width={100*s.candidates/compactRed.firstSample.candidates}/>
      <Bar label={pt?'Falsos positivos, média máxima':'False positives, highest mean'} amount={fmt(s.upperModelMean,2)} width={100*s.upperModelMean/compactRed.firstSample.candidates} model/>
    </button>)}
    <div className={styles.readout} role="status" aria-atomic="true">{reading()}</div>
    {id==='tnos' && <p>{pt?`Cada ponto representa um candidato do CFHT. Dos ${receipts} envios recebidos pelo Minor Planet Center, ${tnos.mpc.cfht} estão nesta seleção e ${tnos.mpc.decam} vieram da câmera DECam.`:
      `Each dot marks a CFHT candidate. Of the ${receipts} submissions received by the Minor Planet Center, ${tnos.mpc.cfht} are in this selection and ${tnos.mpc.decam} came from DECam.`}</p>}
    {id==='quadruples' && <p>{pt?`Dos ${eclipsing} com dois pares eclipsantes, ${regions.galacticBulge} ficam no bojo da Via Láctea, ${regions.largeMagellanicCloud} na Grande Nuvem de Magalhães e ${regions.smallMagellanicCloud} na Pequena.`:
      `Of the ${eclipsing} with two eclipsing pairs, ${regions.galacticBulge} are in the Galactic bulge, ${regions.largeMagellanicCloud} in the Large Magellanic Cloud and ${regions.smallMagellanicCloud} in the Small Magellanic Cloud.`}</p>}
    {id==='dusty-giants' && <p>{pt?'Mesma escala de 0 a 4% nos três grupos. A fração compara as estrelas com poeira ao total de cada grupo.':'All three groups use a 0–4% scale. Fractions give the number of dusty stars over each group’s total.'}</p>}
    {id==='compact-red' && <p>{pt?'Cada área foi analisada separadamente. As barras listradas mostram a maior média entre os modelos testados.':'Each area was analysed separately. Stripes show the largest mean across the models tested.'}</p>}
  </div>;
}
