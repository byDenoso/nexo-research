import {createCmbEngine,type CmbFrame} from './cmb-engine';
import {createFieldEngine} from './cosmic-renderer';
import type {RasterInit,RasterFrame,FieldFrame} from './raster-host';
const scope=self as unknown as {onmessage:((event:MessageEvent)=>void)|null;postMessage:(msg:unknown)=>void};
let draw:((frame:RasterFrame)=>void)|undefined;
scope.onmessage=async({data})=>{try{
  if(data.kind==='init'){
    const canvas:OffscreenCanvas=data.canvas, init:RasterInit=data.init;
    if(init.kind==='cmb'){const engine=await createCmbEngine(canvas,init.small);draw=frame=>engine.draw(frame as CmbFrame);scope.postMessage({kind:'ready',backend:'webgl2',software:false});}
    else{const engine=await createFieldEngine(canvas,init.backend);if(!engine)throw Error('Field renderer unavailable');draw=frame=>{const f=frame as FieldFrame;if(canvas.width!==f.width)canvas.width=f.width;if(canvas.height!==f.height)canvas.height=f.height;engine.draw(new Float32Array(f.values));};scope.postMessage({kind:'ready',backend:engine.backend,software:engine.software});}
    canvas.addEventListener('webglcontextlost',()=>scope.postMessage({kind:'failed'}));
  } else if(data.kind==='draw'&&draw){draw(data.frame);scope.postMessage({kind:'painted'});}
}catch{scope.postMessage({kind:'failed'});}};
