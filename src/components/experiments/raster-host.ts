import type {CmbFrame} from './cmb-engine';
export type RasterInit={kind:'cmb';small:boolean}|{kind:'field';backend:'webgpu'|'webgl2'};
export type FieldFrame={width:number;height:number;values:number[]};
export type RasterFrame=CmbFrame|FieldFrame;
export function openRasterWorker(canvas:HTMLCanvasElement, init:RasterInit, fail:()=>void, signal?:AbortSignal){
  return new Promise<{draw:(frame:RasterFrame)=>void; dispose:()=>void;backend:string;software:boolean}>((resolve,reject)=>{
    let worker:Worker|undefined,stopped=false,ready=false,busy=false,next:RasterFrame|undefined;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const dispose=()=>{if(stopped)return;stopped=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);worker?.terminate();next=undefined;};
    const error=()=>{if(stopped)return;dispose();if(ready)fail();else reject(Error('Raster worker unavailable'));};
    const abort=()=>{dispose();reject(Error('Raster worker aborted'));};
    function draw(frame:RasterFrame){if(stopped)return;if(busy){next=frame;return;}busy=true;worker!.postMessage({kind:'draw',frame});}
    try{
      signal?.throwIfAborted();worker=new Worker(new URL('./raster-worker.ts',import.meta.url),{type:'module'});
      const target=canvas.transferControlToOffscreen();
      worker.addEventListener('error',error);worker.addEventListener('messageerror',error);
      worker.onmessage=({data})=>{if(stopped)return;if(data.kind==='failed'){error();return;}if(data.kind==='ready'){ready=true;clearTimeout(timer);resolve({draw,dispose,backend:data.backend,software:data.software});return;}if(data.kind==='painted'){busy=false;if(next){const frame=next;next=undefined;draw(frame);}}};
      signal?.addEventListener('abort',abort,{once:true});timer=setTimeout(error,15000);worker.postMessage({kind:'init',init,canvas:target},[target]);
    }catch{error();}
  });
}
