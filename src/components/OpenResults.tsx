'use client';

import {useState} from 'react';
import calibration from '../../public/downloads/calibration-models.json';
import matter from '../../public/downloads/matter-fraction.json';
import {CalibrationCursor, plotX as x, plotY as y} from './CalibrationCursor';
import type {Locale} from '@/lib/i18n';

const formatGains = {
  pt: new Intl.NumberFormat('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2}),
  en: new Intl.NumberFormat('en-GB', {minimumFractionDigits:2, maximumFractionDigits:2}),
};
const formatFits = {
  pt: new Intl.NumberFormat('pt-BR', {minimumFractionDigits:5, maximumFractionDigits:5}),
  en: new Intl.NumberFormat('en-GB', {minimumFractionDigits:5, maximumFractionDigits:5}),
};
const matterX = (omega: number) => 36 + 502 * (omega - .29) / .07;

export function OpenResults({locale}: {locale: Locale}) {
  return <><CalibrationPanel locale={locale}/><MatterPanel locale={locale}/></>;
}

function CalibrationPanel({locale}: {locale: Locale}) {
  const [index, setIndex] = useState(0);
  const pt = locale === 'pt';
  const number = formatGains[locale].format;
  const precise = formatFits[locale].format;
  const row = calibration.points[index]!;
  return (
    <section className="instrument" aria-labelledby="calibration-title">
      <div className="instrument-copy"><p className="institute-kicker">{pt ? 'Comparação de modelos' : 'Model comparison'}</p>
        <h2 id="calibration-title">{pt ? 'O pêndulo da calibração' : 'The calibration pendulum'}</h2>
        <p>{pt ? 'Se duas amostras de supernovas diferem ligeiramente em brilho, quanto melhora o ajuste de cada modelo? Compare a energia escura variável no tempo (CPL) com uma contribuição de energia escura no Universo primordial (EDE).' : 'If two supernova samples differ slightly in brightness, how much better does each model fit? Compare evolving dark energy (CPL) with a contribution from early dark energy (EDE).'}</p>
        <p>{pt ? 'Cada ponto fixa a diferença entre as correções de magnitude das supernovas próximas e das supernovas do DES, nessa ordem. Uma milimagnitude (mmag) é um milésimo de magnitude. O eixo vertical mostra quanto cada modelo reduz o χ² em relação ao ΛCDM com a mesma calibração.' : 'Each point fixes the magnitude correction for nearby supernovae minus the correction for the DES sample. One millimagnitude (mmag) is one thousandth of a magnitude. The vertical axis shows how much each model reduces χ² relative to ΛCDM at the same calibration.'}</p>
        <p>{pt ? 'A 0 mmag, o CPL melhora mais o ajuste. A 30 mmag, a ordem se inverte. As linhas conectam os sete valores calculados.' : 'At 0 mmag, CPL improves the fit more. At 30 mmag the ordering reverses. The lines connect the seven fitted values.'}</p>
      </div>
      <div className="instrument-panel"><figure>
        <figcaption>{pt ? 'Ganho de ajuste Δχ²' : 'Fit improvement Δχ²'}</figcaption>
        <svg viewBox="0 0 572 242" role="img" aria-label={pt ? 'Ganho em função da calibração. Os valores estão na tabela abaixo.' : 'Gain versus calibration. Values are available in the table below.'}>
          {[0,5,10,15].map(t => <g key={t}><line className="plot-grid" x1="52" x2="542" y1={y(t)} y2={y(t)}/><text x="40" y={y(t)+4} textAnchor="end">{t}</text></g>)}
          {(['cpl','ede'] as const).map(model => <g key={model} className={'plot-' + model}><polyline points={calibration.points.map(p => x(p.mmag) + ',' + y(p[model])).join(' ')}/>
            {calibration.points.map(p => <circle key={p.mmag} cx={x(p.mmag)} cy={y(p[model])} r="3"/>)}</g>)}
          <CalibrationCursor index={index}/>
          {calibration.points.map(p => <text key={p.mmag} x={x(p.mmag)} y="220" textAnchor="middle">{p.mmag}</text>)}
        </svg>
        <label className="plot-control">{pt ? 'Diferença de calibração' : 'Calibration difference'} Δ <strong>{row.mmag} mmag</strong>
          <input aria-valuetext={row.mmag + ' mmag'} type="range" min="0" max={calibration.points.length - 1} step="1" value={index} onChange={e => setIndex(Number(e.target.value))}/></label>
        <p className="plot-legend" aria-live="polite"><span>CPL <b>{number(row.cpl)}</b></span><span>EDE <b>{number(row.ede)}</b></span></p>
      </figure><details><summary>{pt ? 'Ver valores e dados do ajuste' : 'View fitted values and inputs'}</summary>
        <table><thead><tr><th scope="col">Δ (mmag)</th><th scope="col">Δχ² CPL</th><th scope="col">Δχ² EDE</th></tr></thead>
          <tbody>{calibration.points.map(p => <tr key={p.mmag}><th scope="row">{p.mmag}</th><td>{precise(p.cpl)}</td><td>{precise(p.ede)}</td></tr>)}</tbody></table></details>
        <p className="plot-source">{pt ? '1.820 supernovas DES-Dovekie, DESI DR2 BAO, Planck PR3, ACT DR6 e SPT-3G D1. Ajustes sem SH0ES ou reconstrução do lenteamento da radiação cósmica de fundo.' : '1,820 DES-Dovekie supernovae, DESI DR2 BAO, Planck PR3, ACT DR6 and SPT-3G D1. Fits exclude SH0ES and reconstructed CMB lensing.'}</p>
        <a download href="/downloads/calibration-models.json">{pt ? 'Baixar os sete ajustes (JSON)' : 'Download the seven fits (JSON)'}</a>
      </div>
    </section>
  );
}

function MatterPanel({locale}: {locale: Locale}) {
  const [sample, setSample] = useState(2);
  const pt = locale === 'pt';
  const number = formatGains[locale].format;
  const precise = formatFits[locale].format;
  const sn = matter.compilations[sample]!;
  const beforeX = matterX(sn.baseline);
  const afterX = matterX(sn.step);
  const separation = 'M' + beforeX + ' 77H' + afterX;
  const baseline = pt ? 'Sem degrau' : 'Without step';
  const fitted = pt ? 'Com degrau' : 'With step';
  return (
    <section className="instrument" aria-labelledby="matter-title">
      <div className="instrument-copy"><p className="institute-kicker">{pt ? 'Três sondas da expansão' : 'Three expansion probes'}</p>
        <h2 id="matter-title">{pt ? 'O triângulo de Ωₘ' : 'The Ωₘ triangle'}</h2>
        <p>{pt ? 'Qual fração da densidade crítica do Universo está em matéria? Compare três estimativas no modelo ΛCDM plano. A primeira vem do brilho das supernovas, a segunda da régua acústica das galáxias (BAO), e a terceira da radiação cósmica de fundo (CMB).' : 'What fraction of the critical density of the Universe is matter? Compare three estimates in flat ΛCDM. The first comes from supernova brightness, the second from the acoustic scale in galaxy clustering (BAO), and the third from the cosmic microwave background (CMB).'}</p>
        <p>{pt ? 'O degrau permite uma diferença de calibração das supernovas próximas. Selecione um catálogo para comparar os melhores ajustes antes e depois. As amostras se sobrepõem e seus resultados devem ser lidos individualmente.' : 'The step allows a calibration difference for nearby supernovae. Select a catalogue to compare the best fits before and after. The samples overlap and should be read separately.'}</p>
      </div>
      <div className="instrument-panel"><label className="plot-control">{pt ? 'Catálogo de supernovas' : 'Supernova catalogue'}
        <select value={sample} onChange={e => setSample(Number(e.target.value))}>{matter.compilations.map((c,i) => <option key={c.name} value={i}>{c.name}</option>)}</select></label>
        <figure><figcaption>{pt ? 'Fração de matéria Ωₘ' : 'Matter fraction Ωₘ'}</figcaption>
          <svg viewBox="0 0 572 153" role="img" aria-label={sn.name + ' · ' + baseline + ' ' + precise(sn.baseline) + ' · ' + fitted + ' ' + precise(sn.step)}>
            <line className="plot-grid" x1="36" x2="538" y1="108" y2="108"/>
            {[.29,.30,.31,.32,.33,.34,.35,.36].map(t => <text key={t} x={matterX(t)} y="130" textAnchor="middle">{number(t)}</text>)}
            {Object.entries(matter.references).map(([probe,value],i) => <g key={probe}><line className="plot-guide" x1={matterX(value)} x2={matterX(value)} y1={24+i*18} y2="108"/><text x={matterX(value)} y={18+i*18} textAnchor="middle">{probe.toUpperCase()}</text></g>)}
            <path className="matter-shift" d={separation} style={{d: 'path("' + separation + '")'}}/>
            <g className="plot-cpl matter-mark" style={{transform: 'translateX(' + beforeX + 'px)'}}><circle cy="77" r="7"/></g>
            <g className="plot-ede matter-mark" style={{transform: 'translateX(' + afterX + 'px)'}}><circle cy="77" r="7"/></g>
          </svg>
          <p className="plot-legend" aria-live="polite"><span>{baseline} <b>{precise(sn.baseline)}</b></span><span>{fitted} <b>{precise(sn.step)}</b></span></p>
        </figure>
        <p className="plot-source">DESI DR2 BAO · {precise(matter.references.bao)}<br/>{pt ? 'CMB acústico comprimido' : 'Compressed acoustic CMB'} · {precise(matter.references.cmb)}</p>
        <details><summary>{pt ? 'Ver os quatro catálogos' : 'View all four catalogues'}</summary><table><thead><tr><th scope="col">{pt ? 'Amostra' : 'Sample'}</th><th scope="col">{baseline}</th><th scope="col">{fitted}</th></tr></thead><tbody>
          {matter.compilations.map(c => <tr key={c.name}><th scope="row">{c.name}</th><td>{precise(c.baseline)}</td><td>{precise(c.step)}</td></tr>)}</tbody></table></details>
        <p className="plot-source">{pt ? 'Supernovas com zHD > 0,0233, degrau em zHD < 0,1 e covariância completa. Union3.1 usa intervalos efetivos. Pontos representam melhores ajustes.' : 'Supernovae with zHD > 0.0233, a step at zHD < 0.1 and full covariance. Union3.1 uses effective bins. Points are best fits.'}</p>
        <a download href="/downloads/matter-fraction.json">{pt ? 'Baixar as estimativas (JSON)' : 'Download the estimates (JSON)'}</a>
      </div>
    </section>
  );
}
