import type {Locale} from './i18n';

export type Measure = {label:string; value?:number; low?:number; high?:number; selected?:boolean; second?:boolean; run?:string};
export type Plate = {analysis?:string; figureId?:string; locale:Locale; title:string; unit?:string; source:string; points:Measure[]; note?:string};

const esc = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const lines = (s:string, size:number) => {
  const words = s.trim().split(/\s+/);
  const list=[''];
  for (let word of words) {
    if (list.at(-1)!.length + word.length + 1 > size && list.at(-1)) list.push('');
    while (word.length>size) {list[list.length-1]+=word.slice(0,size); list.push(''); word=word.slice(size);}
    list[list.length-1]=(list.at(-1)!+' '+word).trim();
  }
  return list;
};

// Use the numerical series, never screen coordinates, rounded labels or animated bar widths.
export function plateSvg(plate: Plate, url: string) {
  const {points, unit='', source, title, locale, note} = plate;
  const pt=locale==='pt';
  const values=points.flatMap(p=>[p.value,p.low,p.high]).filter((v):v is number=>v!=null && Number.isFinite(v));
  const min=Math.min(...values,0), max=Math.max(...values,0);
  const x=(v:number)=>448 + (v-min)/(max-min || 1)*454;
  const format=new Intl.NumberFormat(pt?'pt-BR':'en-GB',{maximumSignificantDigits:8,useGrouping:false});
  const tiny=new Intl.NumberFormat(pt?'pt-BR':'en-GB',{notation:'scientific',maximumSignificantDigits:8});
  const fmt=(v:number)=>(v!==0 && Math.abs(v)<1e-6 ? tiny : format).format(v).replace(/^-/,'−');
  const ink='#0a1937', blue='#0033a0', mute='#41536a';
  const text=(s:string,x:number,y:number,size=17,color=ink,weight=400,anchor='start')=>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`;
  let y=104;
  const drawLines=(s:string,len:number,size:number,color=ink,weight=400)=>lines(s,len).map(t=>{
    const value=text(t,42,y,size,color,weight);
    y+=size*1.36;
    return value;
  }).join('');
  let body='<g fill="none" stroke="#0033a0" stroke-width="2.4"><circle cx="57" cy="45" r="14"/><path d="M47 55 67 35"/><circle cx="57" cy="45" r="2" fill="#0033a0"/></g>';
  body+=text('NEXO Research Institute',84,52,22,blue,650)+text('nexoresearch.org',1078,51,17,mute,400,'end');
  body+=drawLines(title+(unit?' ('+unit+')':''),52,29,ink,650);
  if (note) body+=drawLines(note,90,17,mute);
  y+=12;
  const ticks=[...new Set([min,0,max])];
  for(const t of ticks) {
    const nearZero=t===0 && ticks.some(v=>v!==0 && Math.abs(x(v)-x(0))<72);
    if (!nearZero) body+=text(fmt(t),x(t),y,16,mute,500,'middle');
  }
  body+=text(pt?'Medida':'Measurement',42,y,16,mute,500);
  y+=15;
  for(const p of points) {
    const label=lines(p.label,34);
    const interval=p.low!=null && p.high!=null;
    const h=Math.max(interval?76:52,22*label.length+18), cy=y+h/2;
    if(p.selected) body+=`<rect x="28" y="${y}" width="1064" height="${h}" fill="#edf3ff"/>`;
    body+=`<path d="M28 ${y}h1064" stroke="#cdd7e4"/>`;
    body+=label.map((l,i)=>text(l,42,cy+6+(i-(label.length-1)/2)*22,17,ink,p.selected?650:400)).join('');
    body+=`<path d="M448 ${cy}H902" stroke="#cbd5e3"/><path d="M${x(0)} ${cy-13}v26" stroke="#536680"/>`;
    if(p.value!=null) {
      const color=p.second?'#007269':blue;
      const end=x(p.value);
      if(interval) {
        body+=`<rect x="${x(p.low!)}" y="${cy-8}" width="${x(p.high!)-x(p.low!)}" height="16" fill="#ccdef8"/><path d="M${x(p.low!)} ${cy}H${x(p.high!)}m0 -9v18M${x(p.low!)} ${cy-9}v18" stroke="${color}" stroke-width="2"/>`;
        body+=text('['+fmt(p.low!)+', '+fmt(p.high!)+']',1076,cy+22,14,mute,400,'end');
      } else body+=`<path d="M${x(0)} ${cy}H${end}" stroke="${color}" stroke-width="5" ${p.second?'stroke-dasharray="7 4"':''}/>`;
      body+=`<circle cx="${end}" cy="${cy}" r="6" fill="${color}"/>`;
      body+=text(fmt(p.value),1076,cy+(interval?-3:6),19,color,650,'end');
    } else body+=text(pt?'Sem ajuste':'No fit',1076,cy+6,16,mute,400,'end');
    y+=h;
  }
  body+=`<path d="M28 ${y}h1064" stroke="${blue}" stroke-width="2"/>`;
  y+=32;
  body+=drawLines((pt?'Fonte · ':'Source · ')+source,96,16,mute);
  if (plate.analysis || plate.figureId) body+=drawLines([plate.analysis,plate.figureId].filter(Boolean).join(' · '),100,15,mute);
  body+=drawLines(url,106,14,blue);
  const height=Math.ceil(y+18);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="${height}" viewBox="0 0 1120 ${height}" font-family="Figtree,Arial,sans-serif"><title>${esc(title)}</title><metadata>${esc(JSON.stringify({url,...plate}))}</metadata><rect width="1120" height="${height}" fill="#fff"/>${body}</svg>`;
}
