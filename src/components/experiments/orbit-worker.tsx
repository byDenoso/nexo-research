import * as THREE from 'three';
import {createRoot,extend,events} from '@react-three/fiber';
import {Scene} from './OrbitContent';
import type {SceneData,CameraView,SceneProps} from './scene-types';
import type {WireData,OrbitEnvironment,InputData} from './orbit-wire';
const scope=self as unknown as {onmessage:((event:MessageEvent)=>void)|null;postMessage:(msg:unknown)=>void};
class ElementProxy extends EventTarget {
  ownerDocument=new EventTarget();style:Record<string,string>={};
  rect={left:0,top:0,width:1,height:1};
  get clientWidth(){return this.rect.width;}get clientHeight(){return this.rect.height;}
  getBoundingClientRect(){return {...this.rect,right:this.rect.left+this.rect.width,bottom:this.rect.top+this.rect.height};}
  setPointerCapture(){}releasePointerCapture(){}hasPointerCapture(){return false;}focus(){}getRootNode(){return this.ownerDocument;}
  fire(input:InputData){const dispatch=(target:EventTarget)=>{const event=new Event(input.type,{cancelable:true});for(const [k,v] of Object.entries(input)){if(k!=='type')Object.defineProperty(event,k,{value:v});}target.dispatchEvent(event);};dispatch(this);if(['pointermove','pointerup','keydown','keyup'].includes(input.type))dispatch(this.ownerDocument);}
}
const proxy=new ElementProxy(),element=proxy as unknown as HTMLElement;
let root:ReturnType<typeof createRoot>|undefined,store:ReturnType<ReturnType<typeof createRoot>['render']>|undefined;
let environment:OrbitEnvironment,data:SceneData|undefined,view:CameraView,capture:(()=>void)|null=null;
const onView=(v:CameraView)=>scope.postMessage({kind:'view',view:v});
const onReady=()=>scope.postMessage({kind:'ready'});
const onFail=()=>scope.postMessage({kind:'failed'});
const onCapture=(fn:(()=>void)|null)=>{capture=fn;};
const onBlob=(blob:Blob|null)=>scope.postMessage({kind:'blob',blob});
const selectBao=(omegaM:number,h0:number)=>scope.postMessage({kind:'select-bao',omegaM,h0});
const selectSky=(index:number)=>scope.postMessage({kind:'select-sky',index});
function patch(wire:WireData):SceneData{
  if(wire.kind==='bao'){const rows=wire.rows??(data?.kind==='bao'?data.rows:undefined);if(!rows)throw Error('Missing BAO grid');return {...wire,rows,onSelect:selectBao};}
  if(wire.kind==='sky'){const objects=wire.objects??(data?.kind==='sky'?data.objects:undefined);if(!objects)throw Error('Missing sky objects');return {...wire,objects,onSelect:selectSky};}
  return wire;
}
function render(){if(root&&data)store=root.render(<Scene locale={locale} data={data} view={view} onView={onView} onReady={onReady} onFail={onFail} onCapture={onCapture} platform={{element,visible:environment.visible,reduced:environment.reduced,onBlob}}/>);}
let lastEnv:OrbitEnvironment|undefined;
function configure(env:OrbitEnvironment){environment=env;proxy.rect=env;if(store&&(!lastEnv||env.width!==lastEnv.width||env.height!==lastEnv.height||env.dpr!==lastEnv.dpr)){store.getState().setSize(env.width,env.height,env.top,env.left);store.getState().setDpr(env.dpr);}lastEnv=env;}
let initialized=false;
let locale:SceneProps['locale']='pt';
scope.onmessage=async({data:msg})=>{try{
  if(msg.kind==='init'){
    if(initialized)return;initialized=true;locale=msg.locale;environment=msg.environment;proxy.rect=environment;data=patch(msg.data);view=msg.view;
    extend({Group:THREE.Group,Mesh:THREE.Mesh,BufferGeometry:THREE.BufferGeometry,ShaderMaterial:THREE.ShaderMaterial,GridHelper:THREE.GridHelper,SphereGeometry:THREE.SphereGeometry,MeshBasicMaterial:THREE.MeshBasicMaterial,Sprite:THREE.Sprite,SpriteMaterial:THREE.SpriteMaterial,InstancedMesh:THREE.InstancedMesh,IcosahedronGeometry:THREE.IcosahedronGeometry,RingGeometry:THREE.RingGeometry,Color:THREE.Color});const canvas:OffscreenCanvas=msg.canvas;root=createRoot(canvas);
    await root.configure({size:{width:environment.width,height:environment.height,top:environment.top,left:environment.left},dpr:environment.dpr,frameloop:'demand',camera:{fov:42,near:.03,far:100},gl:{antialias:true,powerPreference:'low-power'},events,onCreated:state=>state.events.connect?.(element)});render();
  }else if(msg.kind==='update'){if(msg.data)data=patch(msg.data);if(msg.view)view=msg.view;if(msg.environment)configure(msg.environment);render();}
  else if(msg.kind==='input')proxy.fire(msg.input);
  else if(msg.kind==='capture')capture?.();
}catch{onFail();}};
