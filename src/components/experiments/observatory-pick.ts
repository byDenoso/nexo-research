import type {Selection,SkyPick} from './observatory-protocol';
import {pixelsPerMpc} from './observatory-scale';

export const tolerance = 1e-7;
type Camera = {
  center:[number,number,number]; width:number; height:number;
  cssWidth:number; cssHeight:number; yaw:number; pitch:number; zoom:number;
};

// Match the orthographic shader, including the redshift cut. Only run on explicit picks.
// Selection is by projected distance, not a claim of physical proximity.
export function pickPoint(points:Float32Array[], selection:Selection, camera:Camera, x:number, y:number, nearest=false) {
  const {center:[cx,cy,cz],width,height,cssWidth,cssHeight,yaw,pitch,zoom}=camera;
  const scale=pixelsPerMpc(width,height)*zoom;
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  let best=nearest ? Infinity : 14**2;
  let hit:SkyPick|null=null;
  for (const [layer,data] of points.entries()) {
    if (!selection.layers[layer]) continue;
    for(let j=0;j<data.length;j+=4) {
      const redshift=data[j+3]!;
      if (redshift<selection.min-tolerance || redshift>selection.max+tolerance) continue;
      const dx=data[j]!-cx,dy=data[j+1]!-cy,dz=data[j+2]!-cz;
      const u=.5+(dx*c+dy*s)*scale/width;
      const v=.5-((-dx*s+dy*c)*cp+dz*sp)*scale/height;
      if (u<0 || u>1 || v<0 || v>1) continue;
      const distance=((u-x)*cssWidth)**2+((v-y)*cssHeight)**2;
      if (distance>best) continue;
      best=distance;
      hit={layer,redshift,x:u,y:v};
    }
  }
  return hit;
}
