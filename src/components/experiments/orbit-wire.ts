import type {CameraView,SceneData} from './scene-types';
export type WireData=Omit<Extract<SceneData,{kind:'bao'}>,'onSelect'|'rows'> & {rows?:Extract<SceneData,{kind:'bao'}>['rows']} | Omit<Extract<SceneData,{kind:'sky'}>,'onSelect'|'objects'> & {objects?:Extract<SceneData,{kind:'sky'}>['objects']} | Extract<SceneData,{kind:'flow'}>;
export type OrbitEnvironment={width:number;height:number;left:number;top:number;dpr:number;visible:boolean;reduced:boolean};
export type InputData={type:string;[key:string]:number|string|boolean};
