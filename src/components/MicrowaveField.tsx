'use client';

import {useState} from 'react';
import type {Locale} from '@/lib/i18n';
import {clamp, instruments, skyPosition} from '@/lib/sky-atlas';
import s from './SkyAtlas.module.css';

const maps = [
  {name:'Planck', detail:'SMICA · PR2', url:'https://irsa.ipac.caltech.edu/data/Planck/release_2/all-sky-maps/'},
  {name:'ACT', detail:'DR6.02 · PA5 · 150 GHz', url:'https://lambda.gsfc.nasa.gov/product/act/act_dr6.02/act_dr6.02_maps_info.html'},
  {name:'SPT', detail:'SPT-SZ · 150 GHz', url:'https://lambda.gsfc.nasa.gov/product/spt/spt_sptonly_data_maps_info.html'},
] as const;

const middle = {x:.5,y:.5};
export function MicrowaveField({locale}:{locale:Locale}) {
  const pt = locale==='pt';
  const [fine, setFine] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [active, setActive] = useState(0);
  const [point, setPoint] = useState(middle);
  const {ra,dec} = skyPosition(point.x,point.y);
  const limit = fine ? 100 : 300;
  const degrees = (n:number)=>n.toLocaleString(pt?'pt-BR':'en',{minimumFractionDigits:2, maximumFractionDigits:2})+'°';
  const origin = (n:number)=>clamp(n-.5/zoom,0,1-1/zoom);
  const x0=origin(point.x), y0=origin(point.y);
  function step(event: React.KeyboardEvent) {
    const d=.03/zoom;
    const {x,y}=point;
    switch (event.key) {
      case 'ArrowUp': setPoint({x,y:Math.max(0,y-d)}); break;
      case 'ArrowDown': setPoint({x,y:Math.min(1,y+d)}); break;
      case 'ArrowLeft': setPoint({x:Math.max(0,x-d),y}); break;
      case 'ArrowRight': setPoint({x:Math.min(1,x+d),y}); break;
      case 'Home': setPoint(middle); break;
      default: return;
    }
    event.preventDefault();
  }

  return <section className={s.section} id="campo-cmb" aria-labelledby="field-title">
    <div className={s.head}>
      <div><small>{pt?'Mapas de temperatura':'Temperature maps'}</small>
        <h2 id="field-title">{pt?'O mesmo céu em três telescópios':'One sky through three telescopes'}</h2></div>
      <p>{pt?'Marque uma região para encontrá-la nos três mapas. Compare o tamanho das manchas e veja quais detalhes se repetem. Use as setas para mover a mira.':'Mark a region to locate it in all three maps. Compare the size of the patches and see which details recur. Use the arrow keys to move the reticle.'}</p>
    </div>
    <div className={s.bar}>
      <div className={s.switch} role="group" aria-label={pt?'Filtragem dos mapas':'Map filtering'}>
        <button aria-pressed={!fine} onClick={()=>setFine(false)}>{pt?'Campo completo':'Full field'}</button>
        <button aria-pressed={fine} onClick={()=>setFine(true)}>{pt?'Detalhes finos':'Fine structure'}</button>
      </div>
      <div className={s.switch} role="group" aria-label={pt?'Ampliação comum':'Shared zoom'}>
        {[1,2,4].map(z=><button key={z} aria-pressed={zoom===z} onClick={()=>setZoom(z)}>{z}×</button>)}
        <button onClick={()=>{setPoint(middle);setZoom(1)}}>{pt?'Centrar':'Centre'}</button>
      </div>
    </div>
    <div className={s.mobileMaps} role="group" aria-label={pt?'Telescópio':'Telescope'}>
      {instruments.map((m,i)=><button key={m} aria-pressed={active===i} onClick={()=>setActive(i)}>{m}</button>)}
    </div>
    <div className={s.maps}>
      {maps.map(({name,detail,url},i)=><figure key={name} data-active={i===active}>
        <button className={s.window} aria-label={pt?'Marcar uma posição no mapa '+name:'Mark a position on the '+name+' map'} onKeyDown={step}
          onClick={e=>{
            if (e.detail===0) {setPoint(middle);return}
            const r=e.currentTarget.getBoundingClientRect();
            setPoint({x:clamp(x0+(e.clientX-r.left)/r.width/zoom,0,1),y:clamp(y0+(e.clientY-r.top)/r.height/zoom,0,1)});
          }}>
          <img src={'/observatory/sky/'+name.toLowerCase()+(fine?'-fine':'')+'.png'} key={String(fine)} loading="lazy" width="720" height="540" alt="" draggable={false}
            style={{transform:'translate('+(-x0*zoom*100)+'%,'+(-y0*zoom*100)+'%) scale('+zoom+')'}}/>
          <span className={s.cross} style={{left:(point.x-x0)*zoom*100+'%',top:(point.y-y0)*zoom*100+'%'}}/>
        </button>
        <figcaption><a href={url}>{name}</a> <span>{detail}</span></figcaption>
      </figure>)}
    </div>
    <div className={s.bar}>
      <output className={s.coords}>{pt?'AR':'RA'} {degrees(ra)} · Dec {degrees(dec)}</output>
      <div className={s.scale}>−{limit} µK <i/> +{limit} µK</div>
    </div>
    <p className={s.note}>{pt
      ? 'O azul indica temperaturas mais baixas e o laranja, mais altas. O Planck combina frequências para isolar a CMB. ACT e SPT também registram outras fontes e ruído. O filtro do SPT atenua estruturas extensas.'
      : 'Blue indicates lower temperatures and orange higher ones. Planck combines frequencies to isolate the CMB. ACT and SPT also record other sources and noise. SPT filtering suppresses large-scale structure.'}</p>
    <p className={s.note} aria-live="polite">{fine
      ? (pt?'Detalhes finos subtrai de cada mapa uma versão suavizada a 30′ e muda a escala para ±100 µK.':'Fine structure subtracts a 30′ Gaussian-smoothed copy from each map and sets the scale to ±100 µK.')
      : (pt?'A escala de cor é a mesma nos três painéis. As resoluções e os filtros instrumentais diferem.':'All panels use the same colour range. Beam sizes and instrumental filtering differ.')}</p>
    <details className={s.methods}><summary>{pt?'Como os mapas foram alinhados':'How the maps were aligned'}</summary>
      <p>{pt?'Projeção tangente ICRS centrada em AR 15°, Dec −50°, norte acima e leste à esquerda. A grade mede 720 × 540 pixels, com 1′ por pixel no plano. Reamostragem bilinear e suavização gaussiana adicional de 3′ de largura à meia altura. Valores além da escala recebem a cor extrema.':'ICRS tangent plane centred at RA 15°, Dec −50°, north up and east left. The 720 × 540 grid has 1′ pixels in the plane. Bilinear resampling with 3′ FWHM additional Gaussian smoothing. Values beyond the scale take the endpoint colours.'}</p>
      <p>ESA / Planck Collaboration · NASA/IPAC IRSA · ACT Collaboration · SPT Collaboration · NASA LAMBDA. <a href="/observatory/sky/sources.json">{pt?'Arquivos e hashes':'Files and hashes'}</a></p>
    </details>
  </section>;
}
