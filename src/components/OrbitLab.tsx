'use client';

import {useId, useState} from 'react';
import {giants, period, projectOrbit} from '@/lib/giant-orbits';
import type {Locale} from '@/lib/i18n';
import s from './OrbitLab.module.css';

const scale = 10;
const px = (au:number) => (au*scale).toFixed(3);

export function OrbitLab({locale}:{locale:Locale}) {
  const pt = locale==='pt';
  const [years,time] = useState(0);
  const [tilt,incline] = useState(52);
  const [index,choose] = useState(3);
  const id = useId();
  const selected = giants[index]!;
  const fmt = (n:number,digits=1) => n.toLocaleString(pt?'pt-BR':'en-US',{maximumFractionDigits:digits});
  const au = pt?'ua':'au';
  const yr = pt?'anos':'years';
  const elapsed = years===1 ? (pt?'1 ano':'1 year') : years+' '+yr;
  const view = Math.cos(tilt*Math.PI/180);
  const bodies = giants.map(g=>({...g,...projectOrbit(g.a,g.phase,years,tilt)})).sort((a,b)=>a.depth-b.depth);
  const point = bodies.find(p=>p.a===selected.a)!;
  return <section id="orbital-lab" className={s.lab} aria-labelledby="orbital-question">
    <div className={s.intro}>
      <small>{pt?'Modelo interativo · Sistema Solar':'Interactive model · Solar System'}</small>
      <h2 id="orbital-question">{pt?'Quanto dura um ano em Netuno?':'How long is a year on Neptune?'}</h2>
      <p>{pt?'Quanto mais longe do Sol, maior o caminho e menor a velocidade orbital. Avance o tempo e compare os quatro planetas gigantes.':'Farther from the Sun, planets follow longer paths at lower speeds. Advance time to compare the four giant planets.'}</p>
      <div role="group" aria-label={pt?'Escolher planeta':'Choose a planet'} className={s.planets}>
        {giants.map((g,i)=><button type="button" key={g.en} aria-pressed={i===index} onClick={()=>choose(i)}>
          <i style={{background:g.colour}} aria-hidden="true"/>{g[locale]}
        </button>)}
      </div>
      <dl aria-live="polite" aria-atomic="true">
        <div><dt>{pt?'Raio da órbita':'Orbital radius'}</dt><dd>{fmt(selected.a,2)} {au}</dd></div>
        <div><dt>{pt?'Uma volta':'One orbit'}</dt><dd>{fmt(period(selected.a))} {yr}</dd></div>
      </dl>
    </div>
    <div className={s.instrument}>
      <svg viewBox="-350 -326 700 652" role="img" aria-label={pt?`Projeção ortográfica de órbitas circulares. Destaque para ${selected.pt}.`:`Orthographic view of circular orbits. ${selected.en} highlighted.`}>
        <defs>
          <radialGradient id={id}><stop stopColor="#fff7dd"/><stop offset=".24" stopColor="#f5c867" stopOpacity=".6"/><stop offset="1" stopColor="#ff9228" stopOpacity="0"/></radialGradient>
        </defs>
        <path d="M-321 0H321 M0 -310V310" stroke="#506584" strokeDasharray="2 6"/>
        {giants.map(g=><ellipse key={g.en} cx="0" cy="0" rx={px(g.a)} ry={px(g.a*view)}
          stroke={g.a===selected.a?g.colour:'#536781'} fill="none" strokeWidth={g.a===selected.a?2:1} vectorEffect="non-scaling-stroke"/>)}
        <path d={'M0 0L'+px(point.x)+' '+px(point.y)} stroke={selected.colour} strokeWidth="2" strokeDasharray="6 6"/>
        <circle r="42" fill={'url(#'+id+')'}/><circle r="8" fill="#fff9dc"/>
        {bodies.map(g=><g key={g.en} transform={'translate('+px(g.x)+' '+px(g.y)+')'} data-orbit={g.en}>
          {g.a===selected.a && <circle r="20" stroke={g.colour} fill="none" strokeWidth="2"/>}
          <circle r="9" fill={g.colour} stroke="#091222" strokeWidth="2"/>
        </g>)}
        <path d="M-308 274v14m0 -7h100m0 -7v14" stroke="#abc8f1" strokeWidth="2"/>
        <text x="-258" y="260" textAnchor="middle" fill="#cde1ff" fontSize="24">10 {au}</text>
      </svg>
      <div className={s.controls}>
        <label>{pt?'Tempo decorrido':'Elapsed time'} <span>{elapsed}</span>
          <input type="range" min="0" max="165" step="1" value={years} aria-valuetext={elapsed} onChange={e=>time(e.target.valueAsNumber)}/>
        </label>
        <label>{pt?'Inclinação da vista':'Viewing angle'} <span>{tilt}°</span>
          <input type="range" min="0" max="75" step="1" value={tilt} aria-valuetext={tilt+'°'} onChange={e=>incline(e.target.valueAsNumber)}/>
        </label>
      </div>
    </div>
    <p className={s.key}>{pt?'Uma unidade astronômica (ua) equivale aproximadamente à distância média entre a Terra e o Sol. Órbitas circulares no mesmo plano, com distâncias em escala. Tamanhos e posições iniciais ilustrativos.':'One astronomical unit (au) is approximately the mean Earth–Sun distance. Circular orbits in one plane, with distances to scale. Sizes and starting positions are illustrative.'}{' '}
      <a href="https://science.nasa.gov/solar-system/orbits-and-keplers-laws/">{pt?'Terceira lei de Kepler':'Kepler’s third law'} · NASA</a>
    </p>
  </section>;
}
