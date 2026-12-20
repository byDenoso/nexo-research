import {LENS_MARK} from '@/lib/brand';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function csvDownload(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => '"' + String(v).replaceAll('"', '""') + '"';
  downloadBlob(new Blob([rows.map(row => row.map(cell).join(',')).join('\n') + '\n'], {type:'text/csv;charset=utf-8'}), name + '.csv');
}

export async function savePlate(xml:string, name:string, png:boolean) {
  if (!png) return downloadBlob(new Blob([xml], {type:'image/svg+xml;charset=utf-8'}),name+'.svg');
  // Data URLs work with the portal's img-src policy, including WebKit.
  const image=new Image();
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
  await image.decode();
  const canvas=document.createElement('canvas');
  const ratio=Math.min(3,8192/image.height,Math.sqrt(15_900_000/(image.width*image.height)));
  canvas.width=Math.round(image.width*ratio);
  canvas.height=Math.round(image.height*ratio);
  canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob) throw Error('PNG');
  downloadBlob(blob,name+'.png');
}

export async function captureSvg(svg: SVGSVGElement, name: string, plate:{png:boolean; caption:string; source?:string}) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const nodes = [svg, ...svg.querySelectorAll('*')];
  const clones = [copy, ...copy.querySelectorAll('*')];
  const props = ['color','background-color','fill','fill-opacity','stroke','stroke-width','stroke-dasharray','opacity','font-family','font-size','font-weight','text-anchor'];
  nodes.forEach((node, i) => {
    const style = getComputedStyle(node);
    clones[i]!.setAttribute('style', props.map(k => k + ':' + style.getPropertyValue(k)).join(';'));
  });
  for (const img of copy.querySelectorAll('image')) {
    const href = img.getAttribute('href');
    if (!href || !href.startsWith('/')) continue;
    const response = await fetch(href);
    if (!response.ok) throw Error('Image unavailable');
    if(/\.webp$/i.test(href)) {
      const blob=await response.blob();
      const data=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob);
      });
      img.setAttribute('href',data);
    } else img.setAttribute('href', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(await response.text()));
  }
  copy.setAttribute('xmlns','http://www.w3.org/2000/svg');
  const serialize=(node:SVGSVGElement)=>new XMLSerializer().serializeToString(node);
  const frame=document.createElementNS('http://www.w3.org/2000/svg','svg');
  frame.setAttribute('width','1120');
  frame.setAttribute('height','680');
  frame.setAttribute('viewBox','0 0 1120 680');
  const style=getComputedStyle(svg);
  const bg=document.createElementNS(frame.namespaceURI,'rect');
  bg.setAttribute('width','100%');bg.setAttribute('height','100%');
  bg.setAttribute('fill',style.getPropertyValue('--surface').trim());
  frame.append(bg);
  const label=(text:string,y:number,size:number,x=55)=>{
    const el=document.createElementNS(frame.namespaceURI,'text');
    el.setAttribute('x',String(x));el.setAttribute('y',String(y));el.setAttribute('font-family','Figtree,Arial,sans-serif');
    el.setAttribute('font-size',String(size));el.setAttribute('fill',style.color);
    el.textContent=text;
    frame.append(el);
  };
  const title=svg.getAttribute('aria-label')||name;
  const mark = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  mark.setAttribute('fill', style.color);
  mark.setAttribute('transform', 'translate(54 9) scale(.29)');
  mark.innerHTML = LENS_MARK;
  frame.append(mark);
  label('NEXO Research Institute',34,22,94);
  label(title,67,Math.min(23,1700/title.length));
  copy.setAttribute('x','55');copy.setAttribute('y','82');copy.setAttribute('width','1010');copy.setAttribute('height','464');
  frame.append(copy);
  label(plate.caption,592,Math.min(18,1670/plate.caption.length));
  const source='nexoresearch.org'+location.pathname+(plate.source?' · '+plate.source:'#expansion-models   ·   Hogg (1999), Linder (2003)');
  label(source,633,Math.min(16,1640/source.length));
  return savePlate(serialize(frame),name,plate.png);
}
