import type {Field} from './StudySelection';

// Coordinates are local to the illustrated plate. No positions or counts are
// written back to the catalogue. The full-size viewer always opens the source.
export type Plate = Field | 'map';
type Context = CanvasRenderingContext2D;
type Pointer = {x:number; y:number};
type Frame = Pointer & {time:number; dt:number; strength:number; touch:boolean};
type Draw = (frame:Frame)=>void;
const W=1240, TAU=2*Math.PI, rad=Math.PI/180;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));

function circle(g:Context,x:number,y:number,r:number,fill?:string) {
  g.beginPath();g.arc(x,y,r,0,TAU);
  if (fill) {g.fillStyle=fill;g.fill();} else g.stroke();
}
function glow(g:Context,x:number,y:number,r:number,color:string) {
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
  g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);
}
function aperture(g:Context,x:number,y:number,r:number,ticks=4) {
  g.save();g.translate(x,y);
  g.strokeStyle='#bedfff93';g.lineWidth=1.4;circle(g,0,0,r);
  for(let i=0;i<ticks;i++){
    const major=i%(ticks/4)===0;
    g.strokeStyle=major?'#e5f7ff':'#b9e0ffc4';
    g.lineWidth=major?2.4:1.4;
    g.beginPath();g.moveTo(r-(major?7:0),0);g.lineTo(r+(major?10:5),0);g.stroke();
    g.rotate(TAU/ticks);
  }
  g.restore();
}

// Sample the visible points of the actual responsive image once. Blended
// neighbouring dots may share a peak, so this layer is for illustration only.
function belt(g:Context,source:HTMLImageElement,h:number):Draw {
  const raster=document.createElement('canvas');
  raster.width=W;raster.height=Math.round(h);
  const sample=raster.getContext('2d',{willReadFrequently:true})!;
  sample.drawImage(source,0,0,W,h);
  const pixels=sample.getImageData(0,0,W,raster.height).data;
  const points:{x:number;y:number;vx:number;vy:number;dx:number;dy:number;r:number;distance:number}[]=[];
  const stride=W*4;
  for(let y=1;y<raster.height-1;y++) for(let x=1;x<W-1;x++){
    const i=(y*W+x)*4,b=pixels[i]!;
    if(b<52 || b<pixels[i+1]!*.74 || (x-W/2)**2+(y-h/2)**2<76**2) continue;
    if(b<=pixels[i-4]!||b<pixels[i+4]!||b<=pixels[i-stride]!||b<pixels[i+stride]!||
       b<=pixels[i-stride-4]!||b<=pixels[i-stride+4]!||b<pixels[i+stride-4]!||b<pixels[i+stride+4]!)continue;
    points.push({x:x-W/2,y:y-h/2,vx:0,vy:0,dx:0,dy:0,r:.66+b/188,distance:Math.hypot(x-W/2,y-h/2)});
  }
  raster.width=raster.height=1;
  return ({x,y,dt,strength,time,touch})=>{
    g.fillStyle='#05070b';g.fillRect(-W/2,-h/2,W,h);
    const orbit=30.07*11.4*W/1800;
    for(const distance of [5.2,9.58,19.2,30.07]){
      const neptune=distance===30.07;
      g.strokeStyle=neptune?'#60c8ffcf':'#58b5e555';g.lineWidth=neptune?1.85:1;
      circle(g,0,0,orbit*distance/30.07);
    }
    const angle=Math.atan2(y,x);
    const pulse=clamp(time/1.15);
    g.globalAlpha=(1-pulse)*.6;
    g.strokeStyle='#95caff';g.lineWidth=1.4;circle(g,0,0,orbit+340*pulse);
    g.globalAlpha=strength;
    g.lineWidth=2.9;g.strokeStyle='#b0eaff';
    g.beginPath();g.arc(0,0,orbit,angle-.23,angle+.23);g.stroke();
    // A pair of moving limb marks tracks the bearing on Neptune's orbit.
    g.save();g.rotate(angle);
    for(const side of [-1,1]){
      g.rotate(.24*side);
      g.strokeStyle='#93dafd';g.lineWidth=1.8;
      g.beginPath();g.moveTo(orbit-6,0);g.lineTo(orbit+8,0);g.stroke();
      g.rotate(-.24*side);
    }
    g.restore();
    glow(g,0,0,43,'#ffb75492');glow(g,0,0,17,'#ffdf99d6');
    circle(g,0,0,5,'#fff5cf');
    glow(g,x,y,164,'#2366c433');
    // The elastic displacement depends on the resting distance. Integrate
    // velocity in seconds to keep the wake consistent across refresh rates.
    // Keep the displacement visible beyond a fingertip on a narrow screen.
    const radius=touch?286:205;
    const drag=Math.exp(-(touch?20:14)*dt), spring=(touch?390:178)*dt;
    g.strokeStyle='#69c9ff95';g.lineWidth=1.6;g.beginPath();
    for(const p of points){
      const ax=p.x-x,ay=p.y-y,dist2=ax*ax+ay*ay;
      const dist=dist2<radius*radius?Math.sqrt(dist2):radius;
      const near=1-dist/radius;
      const push=(touch?232:158)*near*near*strength/Math.max(.5,dist);
      const wave=p.distance-orbit-340*pulse;
      const spread=strength*(.024+.065*(1-pulse)*clamp(1-Math.abs(wave)/87));
      p.vx=(p.vx+(ax*push+p.x*spread-p.dx)*spring)*drag;
      p.vy=(p.vy+(ay*push+p.y*spread-p.dy)*spring)*drag;
      p.dx+=p.vx*dt;p.dy+=p.vy*dt;
      const px=p.x+p.dx,py=p.y+p.dy,r=p.r+near*.98;
      const speed=Math.abs(p.vx)+Math.abs(p.vy);
      if(speed>72){g.moveTo(px,py);g.lineTo(px-p.vx*.027,py-p.vy*.027);}
      g.fillStyle=near>.05||speed>90?'#9ce9ff':'#d2e4fa';
      g.globalAlpha=Math.min(1,.61+p.r*.14+near)*(.72+.28*strength);
      g.fillRect(px-r,py-r,r*2,r*2);
    }
    g.globalAlpha=.9;g.stroke();aperture(g,x,y,25);
  };
}

function binary(g:Context,h:number):Draw {
  function star(x:number,y:number,cool:boolean) {
    glow(g,x,y,cool?151:99,cool?'#3885ffb3':'#ff7d2daf');
    glow(g,x,y,cool?75:47,cool?'#83c0ffc4':'#ffb562cf');
    circle(g,x,y,cool?32:19,cool?'#cce5ff':'#ffc383');
    circle(g,x,y,cool?29:17,cool?'#f6fcff':'#ffebc0');
  }
  function pair(cx:number,rotation:number,a:number,b:number,phase:number,normal:number){
    g.save();g.translate(cx,0);g.rotate(rotation*rad);
    g.lineWidth=2.4;
    for(const size of [1,1.816]){
      g.strokeStyle='#9fcaffb5';g.beginPath();
      g.ellipse(0,0,a*size,b*size,0,0,TAU);g.stroke();
    }
    const u=Math.cos(phase)*normal*a,v=Math.sin(phase)*normal*b;
    g.strokeStyle='#c4e0ff55';g.lineWidth=1.4;g.beginPath();
    g.moveTo(u,v);g.lineTo(-1.816*u,-1.816*v);g.stroke();
    aperture(g,0,0,5);star(u,v,true);star(-1.816*u,-1.816*v,false);g.restore();
  }
  return ({x,y,time})=>{
    g.fillStyle='#030713';g.fillRect(-W/2,-h/2,W,h);
    glow(g,0,0,650,'#102954a8');
    g.strokeStyle='#7095c5';g.lineWidth=2;
    for(const sx of [-1,1])for(const sy of [-1,1]){
      g.beginPath();g.moveTo(490*sx,328*sy);g.lineTo(534*sx,328*sy);g.lineTo(534*sx,284*sy);g.stroke();
    }
    g.rotate(-18*rad);g.strokeStyle='#82abe4';g.setLineDash([5,9]);
    g.beginPath();g.ellipse(0,0,350,202,0,0,TAU);g.stroke();g.setLineDash([]);
    g.strokeStyle='#accfff55';g.beginPath();g.moveTo(-350,0);g.lineTo(350,0);g.stroke();
    aperture(g,0,0,5);
    const offset=(x*.0027+y*.0014)*clamp(time*2.1);
    pair(-350,41,76,42,time*1.48+offset,-1);
    pair(350,-28,68,47,time*2.12-offset,1);
  };
}

function dust(g:Context):Draw {
  // Deterministic grains in a tilted disc. Near and far sides are drawn
  // separately so the stellar photosphere occludes the back of the disc.
  const grains=Array.from({length:1160},(_,i)=>{
    const a=270+((i*197)%251);
    return {a,b:a*(.39+.038*Math.sin(i*78)),size:.7+1.65*(i%13)/13,
      angle:i*2.399963+.35*Math.sin(i*31.7),omega:.86*(270/a)**1.5,light:.33+.52*(i%7)/7};
  });
  return ({x,y,time})=>{
    g.fillStyle='#030713';g.fillRect(-620,-400,1240,800);
    g.rotate(-18*rad);glow(g,0,0,515,'#532339a8');
    glow(g,0,0,385,'#ff6d264f');glow(g,0,0,215,'#ff9c4dcc');
    const tx=x*.951-y*.309,ty=x*.309+y*.951;
    for(const front of [false,true]){
      if(front){
        const light=g.createRadialGradient(-24,-31,0,-6,-5,137);
        light.addColorStop(0,'#fff9df');light.addColorStop(.68,'#ffc26c');
        light.addColorStop(.9,'#ff8939');light.addColorStop(1,'#cc4818');
        g.fillStyle=light;g.beginPath();g.arc(0,0,127,0,TAU);g.fill();
        g.beginPath();g.ellipse(0,-13,166,65,0,0,Math.PI);
        g.strokeStyle='#ffe6bbba';g.lineWidth=2;g.stroke();
        g.beginPath();g.moveTo(-176,4);g.lineTo(-165,-15);g.lineTo(-152,-1);g.stroke();
      }
      for(const p of grains){
        const t=p.angle+time*p.omega;
        const px=Math.cos(t)*p.a,py=Math.sin(t)*p.b;
        if((py>=0)!==front)continue;
        const energy=clamp(1-((px-tx)**2+(py-ty)**2)/27000);
        const r=p.size*(1+energy*.95);
        g.fillStyle=energy>.2?'#fff6cc':p.a%3?'#ffb575':'#ffda8c';
        g.globalAlpha=clamp(p.light*(1.25-(p.a-270)/330)+energy);
        g.fillRect(px-r,py-r,2*r,2*r);
      }
      g.globalAlpha=1;
    }
    glow(g,tx,ty,158,'#ff9c3d33');
  };
}

function lens(g:Context,img:HTMLImageElement,h:number):Draw {
  const original=new Image();
  original.src=img.src;
  return ({x,y,strength})=>{
    const radius=166*(.66+.34*strength);
    const ref=original.complete&&original.naturalWidth?original:img;
    g.save();
    g.fillStyle='#03060e50';g.fillRect(-620,-h/2,1240,h);
    g.beginPath();g.arc(x,y,radius,0,TAU);g.clip();
    g.translate(x,y);g.scale(2.5,2.5);
    g.drawImage(ref,-620-x,-h/2-y,W,h);g.restore();
    g.strokeStyle='#000919e6';g.lineWidth=10;circle(g,x,y,radius);
    aperture(g,x,y,radius,40);
    g.lineWidth=1.3;g.strokeStyle='#f2f9ffbd';circle(g,x,y,10);
  };
}

function scan(g:Context,img:HTMLImageElement,h:number):Draw {
  return ({x,y})=>{
    const r=Math.max(30,Math.hypot(x,y)),a=Math.atan2(y,x);
    g.fillStyle='#02071266';g.fillRect(-620,-h/2,W,h);
    g.save();g.beginPath();g.arc(0,0,r+48,0,TAU);g.arc(0,0,Math.max(0,r-48),0,TAU,true);g.clip('evenodd');
    g.drawImage(img,-620,-h/2,W,h);
    g.globalCompositeOperation='lighter';g.globalAlpha=.85;g.drawImage(img,-620,-h/2,W,h);g.restore();
    g.strokeStyle='#8acaff7d';g.lineWidth=1.45;
    for(const edge of [r-48,r+48])if(edge>0)circle(g,0,0,edge);
    g.strokeStyle='#bcefff9e';g.beginPath();g.moveTo(0,0);g.lineTo(855*Math.cos(a),855*Math.sin(a));g.stroke();
    aperture(g,x,y,26);
  };
}

export function instrument(field:Plate,g:Context,img:HTMLImageElement,h:number):Draw {
  switch(field){
    case 'tnos':return belt(g,img,h);
    case 'quadruples':return binary(g,h);
    case 'dusty-giants':return dust(g);
    case 'map':
    case 'compact-red':return lens(g,img,h);
    case 'desi':return scan(g,img,h);
  }
}
