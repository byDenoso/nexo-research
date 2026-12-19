import manifest from '../../../public/observatory/provenance.json';
import {readSky} from './observatory-data';
import {tolerance} from './observatory-pick';
import {pixelsPerMpc} from './observatory-scale';
import type {Counts, EngineCallbacks, Selection, SkyPick} from './observatory-protocol';
import type {Observatory} from './observatory-renderer';

// The fixed camera uses the same orthographic basis, observer and scale as the GL first frame.
// Store projected positions in Mpc so resizing or zooming never resamples a screenshot.
export function projectPlane(coords:Float32Array) {
  const [cx,cy,cz] = manifest.camera_center_Mpc as [number,number,number];
  const yaw = manifest.initial_yaw_rad, pitch = manifest.initial_pitch_deg*Math.PI/180;
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const sky = new Float32Array(coords.length/4*3);
  for (let j=0,k=0;j<coords.length;j+=4,k+=3) {
    const x=coords[j]!-cx, y=coords[j+1]!-cy, z=coords[j+2]!-cz;
    sky[k] = x*c+y*s;
    sky[k+1] = -((-x*s+y*c)*cp+z*sp);
    sky[k+2] = coords[j+3]!;
  }
  return sky;
}

export async function mountPlane(host:HTMLElement, callbacks:Omit<EngineCallbacks,'size'>, signal:AbortSignal):Promise<Observatory> {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('2d',{alpha:false});
  if (!context) throw Error('Canvas unavailable');
  const sky=(await readSky(signal)).map(projectPlane);
  signal.throwIfAborted();
  canvas.setAttribute('aria-hidden','true');
  let zoom=1, dx=0, dy=0, frame=0;
  let selection:Selection={min:.1,max:.4,layers:[true,true]};
  function visible(visit:(layer:number,x:number,y:number,z:number)=>void) {
    const w=host.clientWidth,h=host.clientHeight;
    const scale=pixelsPerMpc(w,h)*zoom;
    const counts:Counts=[0,0];
    const min=selection.min-tolerance,max=selection.max+tolerance;
    sky.forEach((data,layer)=>{
      if (!selection.layers[layer]) return;
      let count=0;
      for(let i=0;i<data.length;i+=3){
        const z=data[i+2]!;
        if (z<min || z>max) continue;
        const x=w*(.5+dx)+data[i]!*scale,y=h*(.5+dy)+data[i+1]!*scale;
        if(x<0 || x>w || y<0 || y>h) continue;
        count++;
        visit(layer,x,y,z);
      }
      counts[layer]=count;
    });
    return counts;
  }
  function draw() {
    frame=0;
    const dpr=Math.min(2, devicePixelRatio || 1), w=host.clientWidth,h=host.clientHeight;
    if (!w || !h) return;
    const ctx=context!;
    if (canvas.width!==Math.round(w*dpr)) canvas.width=Math.round(w*dpr);
    if (canvas.height!==Math.round(h*dpr)) canvas.height=Math.round(h*dpr);
    const light=document.documentElement.dataset.theme==='light';
    ctx.fillStyle=light?'#f5f8fe':'#050b18';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height), data=pixels.data;
    const blue=light?[10,76,185]:[168,202,242];
    ctx.fillStyle=light?'#ac5400':'#ffc775';
    const clusters:number[]=[];
    const counts=visible((layer,x,y)=>{
      if(layer===1) {clusters.push(x*dpr,y*dpr);return;}
      const i=(Math.min(canvas.height-1,Math.floor(y*dpr))*canvas.width+Math.min(canvas.width-1,Math.floor(x*dpr)))*4;
      for(let k=0;k<3;k++) data[i+k]=.5*(data[i+k]!+blue[k]!);
    });
    ctx.putImageData(pixels,0,0);
    const radius=1.65*dpr;
    for(let i=0;i<clusters.length;i+=2){
      ctx.fillRect(clusters[i]!-radius,clusters[i+1]!-radius,2*radius,2*radius);
    }
    callbacks.scale(pixelsPerMpc(w,h)*zoom);
    callbacks.counts(counts);
  }
  function schedule() {
    callbacks.picked(null);
    if(!frame) frame=requestAnimationFrame(draw);
  }
  const size=new ResizeObserver(schedule),theme=new MutationObserver(schedule);
  function dispose() {
    cancelAnimationFrame(frame);
    size.disconnect();theme.disconnect();canvas.remove();
    signal.removeEventListener('abort',dispose);
  }
  draw();
  host.append(canvas);
  size.observe(host);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  signal.addEventListener('abort',dispose,{once:true});
  return {
    dispose, play(){}, interruptCamera(){},
    select(next) {selection=next;schedule();},
    reset(){zoom=1;dx=dy=0;schedule();},
    zoomBy(factor) {zoom=Math.max(.78,Math.min(8,zoom*factor));schedule();},
    rotate(x,y){
      dx=Math.max(-.45*zoom,Math.min(.45*zoom,dx+x/host.clientWidth));
      dy=Math.max(-.45*zoom,Math.min(.45*zoom,dy+y/host.clientHeight));
      schedule();
    },
    pick(u,v,nearest=false) {
      let best=nearest ? Infinity : 14**2;
      let hit:SkyPick|null=null;
      const w=host.clientWidth,h=host.clientHeight;
      visible((layer,x,y,redshift)=>{
        const distance=(x-u*w)**2+(y-v*h)**2;
        if(distance<best){best=distance;hit={layer,x:x/w,y:y/h,redshift};}
      });
      callbacks.picked(hit);
    },
    exportPNG(done){if(frame){cancelAnimationFrame(frame);draw();}canvas.toBlob(done,'image/png');}
  };
}
