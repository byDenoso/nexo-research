'use client';

import {useState} from 'react';
import type {Locale} from '@/lib/i18n';

type Topic = 'expansao'|'supernovas'|'cmb'|'aglomerados'|'grupo-local';
type Choice = {label:[string,string]; description:[string,string]; value:number};
const choices: Record<Exclude<Topic,'aglomerados'>,{max:number; items:Choice[]}> = {
  expansao:{max:4.2,items:[
    {label:['Extremo inferior','Lower end'],description:['A combinação menos favorável ainda indica preferência pelo modelo variável, no intervalo relatado.','The least favourable combination still indicates a preference for the evolving model within the reported range.'],value:2.8},
    {label:['Extremo superior','Upper end'],description:['A combinação mais favorável tem preferência maior. Isso mostra a influência da escolha da amostra.','The most favourable combination yields a stronger preference. This illustrates the influence of sample choice.'],value:4.2},
  ]},
  supernovas:{max:1701,items:[
    {label:['Curvas de luz','Light curves'],description:['Uma curva acompanha a evolução do brilho de uma supernova.','A light curve follows how the brightness of a supernova changes.'],value:1701},
    {label:['Supernovas distintas','Distinct supernovae'],description:['Algumas supernovas aparecem em mais de uma curva de luz; este é o conjunto de objetos distintos.','Some supernovae appear in more than one light curve; this is the set of distinct objects.'],value:1550},
  ]},
  cmb:{max:1.15,items:[
    {label:['Previsão de referência','Reference prediction'],description:['O modelo de referência define a intensidade esperada do lenteamento.','The reference model defines the expected lensing strength.'],value:1},
    {label:['Reconstrução conjunta','Joint reconstruction'],description:['A intensidade observada está próxima da previsão de referência. O estudo informa a incerteza dessa comparação.','The observed strength is close to the reference prediction. The study reports uncertainty for this comparison.'],value:1.025},
  ]},
  'grupo-local':{max:1,items:[
    {label:['Sawala e colaboradores','Sawala and colleagues'],description:['A previsão deste estudo deixa possibilidades comparáveis de fusão e de não fusão no horizonte considerado.','This study’s forecast gives comparable possibilities of merger and no merger over its time horizon.'],value:.5},
    {label:['Wu e colaboradores','Wu and colleagues'],description:['Com movimentos próprios atualizados, o modelo de referência deste estudo favorece a fusão.','With updated proper motions, this study’s fiducial model favours a merger.'],value:.9},
  ]},
};

export function KnowledgeComparison({topic,locale}:{topic:Topic;locale:Locale}) {
  const i=locale==='pt'?0:1;
  const [active,setActive]=useState(0);
  if(topic==='aglomerados'){
    const states=[{label:['Relaxado','Relaxed'],x:96,description:['A galáxia brilhante aparece próxima do pico de raios X.','The brightest galaxy appears near the X-ray peak.']},{label:['Perturbado','Disturbed'],x:148,description:['A separação é maior; o estudo usa esse deslocamento para classificar o sistema.','The separation is larger; the study uses it to classify the system.']}];
    const state=states[active]!;
    return <div className="nx-knowledge-compare"><p className="kicker">{i===0?'Ilustração do critério do estudo':'Illustration of the study criterion'}</p>
      <div className="nx-explore-categories" role="group" aria-label={i===0?'Escolha a estrutura':'Choose the structure'}>{states.map((s,k)=><button type="button" key={k} aria-pressed={k===active} onClick={()=>setActive(k)}>{s.label[i]}</button>)}</div>
      <svg viewBox="0 0 240 88" role="img" aria-label={state.description[i]}><ellipse cx="96" cy="44" rx="54" ry="32" fill="currentColor" opacity=".08"/><circle cx="96" cy="44" r="20" fill="var(--accent)" opacity=".25"/><circle cx="96" cy="44" r="8" fill="var(--accent)"/><line x1="96" y1="44" x2={state.x} y2="44" stroke="currentColor" strokeDasharray="3 3"/><g style={{transform:`translateX(${state.x-96}px)`}} className="nx-knowledge-marker"><circle cx="96" cy="44" r="4" stroke="currentColor" strokeWidth="2" fill="#e0af72"/></g><text x="12" y="82" fontSize="9" fill="currentColor">{i===0?'Pico em raios X':'X-ray peak'}</text><text x="228" y="82" fontSize="9" fill="currentColor" textAnchor="end">{i===0?'Galáxia brilhante':'Brightest galaxy'}</text></svg>
      <p role="status">{state.description[i]}</p></div>;
  }
  const series=choices[topic];const item=series.items[active]!;
  return <div className="nx-knowledge-compare"><p className="kicker">{i===0?'Compare os resultados citados':'Compare the cited results'}</p>
    <div className="nx-explore-categories" role="group" aria-label={i===0?'Escolher comparação':'Choose comparison'}>{series.items.map((choice,k)=><button type="button" key={k} aria-pressed={k===active} onClick={()=>setActive(k)}>{choice.label[i]}</button>)}</div>
    <div className="nx-knowledge-track" aria-hidden="true"><div style={{transform:`scaleX(${item.value/series.max})`}}/></div>
    <p role="status">{item.description[i]}</p>
  </div>;
}
