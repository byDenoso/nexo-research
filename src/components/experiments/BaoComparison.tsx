'use client';
import {lazy,Suspense,useState} from 'react';
import type {Locale} from '@/lib/i18n';

const BaoSurface=lazy(()=>import('../BaoSurface'));

export function BaoComparison({locale}:{locale:Locale}) {
  const pt=locale==='pt';
  const [scenario,setScenario]=useState('baseline');
  const [active,setActive]=useState(false);
  const fixed=scenario!=='shortRuler';
  return <section className="wrap bao-comparison" id="comparar-sondas" aria-labelledby="bao-title">
    <p className="nx-eyebrow">DESI DR2 · {pt?'Inferência com dados observacionais':'Inference from observations'}</p>
    <h2 id="bao-title">{pt?'Como as galáxias medem a expansão?':'How do galaxies trace expansion?'}</h2>
    <p>{pt?'A distribuição de galáxias guarda uma distância característica, a régua acústica. Compare os ajustes com e sem o grupo LRG2. A superfície mostra o que os dados permitem sob um modelo ΛCDM plano e uma régua fixa de 147,5 Mpc.':'Galaxy clustering preserves a characteristic distance, the acoustic ruler. Compare fits with and without the LRG2 group. The surface shows what the data allow for flat ΛCDM with a fixed 147.5 Mpc ruler.'}</p>
    <div className="experiment-tools">
      <label>{pt?'Cenário':'Scenario'}
        <select value={scenario} onChange={e=>{setScenario(e.target.value);if(e.target.value==='shortRuler')setActive(false);}}>
          <option value="baseline">{pt?'Todos os traçadores':'All tracers'}</option>
          <option value="withoutLrg2">{pt?'Sem LRG2':'Without LRG2'}</option>
          <option value="shortRuler">{pt?'Régua mais curta':'Shorter ruler'}</option>
        </select>
      </label>
      <button type="button" disabled={!fixed} aria-expanded={active} onClick={()=>setActive(!active)}>3D · BAO</button>
    </div>
    {!fixed && <p role="status">{pt?'A escala absoluta inferida com BAO depende do comprimento adotado para a régua. Uma régua mais curta requer recalcular a superfície. Por isso a malha de 147,5 Mpc fica oculta neste cenário.':'The absolute scale inferred from BAO depends on the assumed ruler length. A shorter ruler requires recomputing the fit, so the 147.5 Mpc surface is hidden for this scenario.'}</p>}
    {active && fixed && <Suspense fallback={<p role="status">{pt?'Calculando a superfície…':'Computing the surface…'}</p>}>
      <BaoSurface key={scenario} cut={scenario==='withoutLrg2'} locale={locale}/>
    </Suspense>}
  </section>;
}
