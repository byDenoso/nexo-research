'use client';
import {useEffect,useRef,useState} from 'react';
import {Canvas} from '@react-three/fiber';
import {Scene} from './OrbitContent';
import {downloadBlob} from './download';
import type {SceneProps,SceneData} from './scene-types';
import type {WireData,OrbitEnvironment,InputData} from './orbit-wire';
function WorkerScene(props:SceneProps & {fallback:()=>void}){
  const ref=useRef<HTMLDivElement>(null),workerRef=useRef<Worker|null>(null),latest=useRef(props),sync=useRef<()=>void>(()=>{});
  latest.current=props;
  useEffect(()=>{
    const host=ref.current!;const canvas=document.createElement("canvas");canvas.style.cssText="width:100%;height:100%;display:block";canvas.dataset.renderer="initializing";host.append(canvas);let worker:Worker|undefined,ready=false,closed=false,visible=false,queued=0;let prev:SceneData|undefined,prevView:SceneProps['view']|undefined,prevEnv:string|undefined;
    const motion=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)');
    const env=():OrbitEnvironment=>{const rect=canvas.getBoundingClientRect();return {width:Math.max(1,rect.width),height:Math.max(1,rect.height),left:rect.left,top:rect.top,dpr:Math.max(1,Math.min(devicePixelRatio||1,1.5)),visible:visible&&!document.hidden,reduced:motion.matches};};
    function dto(data:SceneData):WireData{if(data.kind==='bao'){const {onSelect,rows,...rest}=data;return {...rest,rows:prev?.kind==='bao'&&prev.rows===rows?undefined:rows};}if(data.kind==='sky'){const {onSelect,objects,...rest}=data;return {...rest,objects:prev?.kind==='sky'&&prev.objects===objects?undefined:objects};}return data;}
    function push(){queued=0;if(!worker||!ready||closed)return;const p=latest.current,environment=env(),key=JSON.stringify(environment);const data=prev!==p.data?dto(p.data):undefined;const view=prevView!==p.view?p.view:undefined;if(!data&&!view&&key===prevEnv)return;worker.postMessage({kind:'update',data,view,environment:key!==prevEnv?environment:undefined});prev=p.data;prevView=p.view;prevEnv=key;}
    function signal(){if(!queued)queued=requestAnimationFrame(push);}
    function immediate(){cancelAnimationFrame(queued);queued=0;push();}
    sync.current=signal;
    const fallback=()=>{if(closed)return;closed=true;worker?.terminate();workerRef.current=null;canvas.remove();if(ready)latest.current.onFail();else latest.current.fallback();};
    if(typeof Worker!=='function'||typeof canvas.transferControlToOffscreen!=='function'){fallback();return;}
    try {worker=new Worker(new URL('./orbit-worker.tsx',import.meta.url),{type:'module'});const offscreen=canvas.transferControlToOffscreen();workerRef.current=worker;
      worker.onmessage=({data})=>{if(closed)return;const p=latest.current;switch(data.kind){case 'failed':fallback();break;case 'ready':if(!ready){ready=true;clearTimeout(timer);canvas.dataset.renderer='worker';p.onReady();p.onCapture(()=>worker?.postMessage({kind:'capture'}));signal();}break;case 'view':p.onView(data.view);break;case 'select-bao':if(p.data.kind==='bao')p.data.onSelect(data.omegaM,data.h0);break;case 'select-sky':if(p.data.kind==='sky')p.data.onSelect(data.index);break;case 'blob':if(data.blob)downloadBlob(data.blob,'nexo-'+p.data.kind+'.png');break;}};
      worker.onerror=fallback;worker.onmessageerror=fallback;
      const p=latest.current,environment=env();worker.postMessage({kind:'init',canvas:offscreen,locale:p.locale,data:dto(p.data),view:p.view,environment},[offscreen]);prev=p.data;prevView=p.view;prevEnv=JSON.stringify(environment);
    }catch{fallback();return;}
    const timer=setTimeout(fallback,12000);
    const visibility=new IntersectionObserver(([entry])=>{visible=Boolean(entry?.isIntersecting);signal();});visibility.observe(canvas);
    const resize=new ResizeObserver(signal);resize.observe(canvas);
    const touch=()=>{canvas.style.touchAction=coarse.matches?'pan-y':'none';};touch();
    function event(e:Event){if(!ready||closed)return;const ev=e as PointerEvent&WheelEvent&KeyboardEvent,rect=canvas.getBoundingClientRect();if(e.type==='pointerdown')try{canvas.setPointerCapture(ev.pointerId);}catch{}if(e.type==='wheel'&&!coarse.matches||e.type==='contextmenu')e.preventDefault();
      const input:InputData={type:e.type,clientX:ev.clientX||0,clientY:ev.clientY||0,pageX:ev.pageX||0,pageY:ev.pageY||0,offsetX:(ev.clientX||0)-rect.left,offsetY:(ev.clientY||0)-rect.top,pointerId:ev.pointerId||0,pointerType:ev.pointerType||'mouse',button:ev.button||0,buttons:ev.buttons||0,deltaX:ev.deltaX||0,deltaY:ev.deltaY||0,deltaMode:ev.deltaMode||0,ctrlKey:!!ev.ctrlKey,metaKey:!!ev.metaKey,shiftKey:!!ev.shiftKey,altKey:!!ev.altKey,key:ev.key||'',code:ev.code||''};worker?.postMessage({kind:'input',input});}
    const inputEvents=['pointerdown','pointerup','pointermove','pointercancel','pointerleave','lostpointercapture','click','dblclick','contextmenu','wheel','keydown','keyup'];for(const name of inputEvents)canvas.addEventListener(name,event,{passive:false});
    window.addEventListener('scroll',signal,{passive:true});window.addEventListener('resize',signal);document.addEventListener('visibilitychange',immediate);motion.addEventListener('change',immediate);coarse.addEventListener('change',touch);
    return()=>{closed=true;clearTimeout(timer);cancelAnimationFrame(queued);worker?.terminate();canvas.remove();workerRef.current=null;resize.disconnect();visibility.disconnect();for(const name of inputEvents)canvas.removeEventListener(name,event);window.removeEventListener('scroll',signal);window.removeEventListener('resize',signal);document.removeEventListener('visibilitychange',immediate);motion.removeEventListener('change',immediate);coarse.removeEventListener('change',touch);latest.current.onCapture(null);sync.current=()=>{};};
  },[]);
  useEffect(()=>sync.current(),[props.data,props.view]);
  return <div ref={ref} style={{width:'100%',height:'100%',display:'block'}}/>;
}
export default function OrbitScene(props:SceneProps) {
  const [main,setMain]=useState(false);
  if(!main)return <WorkerScene {...props} fallback={()=>setMain(true)}/>;
  return <Canvas frameloop="demand" dpr={[1,1.5]} camera={{fov:42,near:.03,far:100}}
    gl={{antialias:true,powerPreference:'low-power'}}><Scene {...props}/></Canvas>;
}
