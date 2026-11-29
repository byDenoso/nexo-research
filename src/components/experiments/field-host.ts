import {openRasterWorker} from './raster-host';
import {createFieldEngine} from './cosmic-renderer';
export type FieldRenderer={canvas:HTMLCanvasElement;width:number;height:number;draw:(v:Float32Array<ArrayBuffer>)=>void;resize:(width:number,height:number)=>void;dispose:()=>void;backend:string;software:boolean;thread:'worker'|'main'};
export async function createField(signal:AbortSignal,fail:()=>void):Promise<FieldRenderer|null> {
  for(const backend of ['webgpu','webgl2'] as const){
    for(const thread of ['worker','main'] as const){
      signal.throwIfAborted();const canvas=document.createElement('canvas');
      if(thread==='worker'){
        if(typeof Worker!=='function'||typeof canvas.transferControlToOffscreen!=='function')continue;
        if(backend==='webgpu'&&!navigator.gpu)continue;
        try{const worker=await openRasterWorker(canvas,{kind:'field',backend},fail,signal);const field:FieldRenderer={canvas,width:300,height:150,backend:worker.backend,software:worker.software,thread,resize(w,h){field.width=w;field.height=h;},draw(v){worker.draw({width:field.width,height:field.height,values:Array.from(v)});},dispose:worker.dispose};return field;}catch{continue;}
      }else{
        const engine=await createFieldEngine(canvas,backend);if(!engine)continue;
        const field:FieldRenderer={canvas,width:300,height:150,backend:engine.backend,software:engine.software,thread,resize(w,h){field.width=canvas.width=w;field.height=canvas.height=h;},draw:engine.draw,dispose:engine.dispose};return field;
      }
    }
  }return null;
}
