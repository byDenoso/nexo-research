// The Planck SMICA temperature map on a sphere. One full-screen triangle; each fragment casts a ray
// at the unit sphere, turns the hit point into galactic (l, b), samples the equirectangular texture
// (grey = ΔT between −limit and +limit µK) and applies a diverging scale. No library, no meshes.
const vertex = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D map; uniform mat3 rot; uniform float aspect, zoom;
const float PI = 3.141592653589793;
vec3 scale(float t){
  vec3 c0 = vec3(0.09,0.16,0.52), c1 = vec3(0.25,0.45,1.0), c2 = vec3(0.95,0.96,0.98), c3 = vec3(0.96,0.62,0.27), c4 = vec3(0.70,0.16,0.12);
  t = clamp(t,0.0,1.0)*4.0;
  if(t<1.0) return mix(c0,c1,t); if(t<2.0) return mix(c1,c2,t-1.0); if(t<3.0) return mix(c2,c3,t-2.0); return mix(c3,c4,t-3.0);
}
void main(){
  vec2 q = uv * vec2(aspect, 1.0) / zoom;
  float r2 = dot(q,q);
  if(r2 > 1.0){ o = vec4(0.0); return; }
  vec3 n = vec3(q, sqrt(1.0 - r2));
  vec3 d = rot * n;
  float l = atan(d.y, d.x), b = asin(clamp(d.z,-1.0,1.0));
  vec2 st = vec2(fract(0.5 - l/(2.0*PI)), 0.5 - b/PI);
  float g = texture(map, st).r;
  vec3 c = scale(g);
  float rim = smoothstep(1.0, 0.92, sqrt(r2));
  float light = 0.82 + 0.18*n.z;
  o = vec4(c*light, rim);
  o.rgb *= o.a;
}`;

function matrix(yaw: number, pitch: number, target: Float32Array<ArrayBuffer>) {
  // camera looks along -z; columns map screen axes to galactic xyz
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // screen x → east, screen y → north, screen z → out of the sphere toward the viewer
  target[0] = -sy; target[1] = cy; target[2] = 0;
  target[3] = -sp * cy; target[4] = -sp * sy; target[5] = cp;
  target[6] = cp * cy; target[7] = cp * sy; target[8] = sp;
  return target;
}

export type CmbFrame = {width:number;height:number;yaw:number;pitch:number;zoom:number};
export async function createCmbEngine(canvas:HTMLCanvasElement|OffscreenCanvas, small:boolean) {
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'}) as WebGL2RenderingContext|null;
  if(!gl)throw Error('WebGL2 unavailable');
  const program=gl.createProgram()!;let buffer:WebGLBuffer|null=null, texture:WebGLTexture|null=null;
  const dispose=()=>{gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);};
  try {
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
      const shader=gl.createShader(kind)!;gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);throw Error('CMB shader compilation failed');}
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('CMB shader link failed');gl.useProgram(program);
    buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    const url=`/observatory/cmb-smica-${small?1024:2048}.png`;
    let img:HTMLImageElement|ImageBitmap;
    if(typeof document === 'undefined'){const response=await fetch(url);if(!response.ok)throw Error('CMB map unavailable');img=await createImageBitmap(await response.blob());}
    else {img=new Image();img.src=url;await img.decode();}
    texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,img);
    if('close' in img)img.close();
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const uRot=gl.getUniformLocation(program,'rot'),uAsp=gl.getUniformLocation(program,'aspect'),uZoom=gl.getUniformLocation(program,'zoom');
    const rotation=new Float32Array(9);let width=0,height=0,lastZoom=-1;
    return {draw(v:CmbFrame){if(width!==v.width||height!==v.height){width=v.width;height=v.height;canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);gl.uniform1f(uAsp,width/height);}
      gl.uniformMatrix3fv(uRot,false,matrix(v.yaw,v.pitch,rotation));if(lastZoom!==v.zoom){gl.uniform1f(uZoom,v.zoom);lastZoom=v.zoom;}gl.drawArrays(gl.TRIANGLES,0,3);},dispose};
  }catch(e){dispose();throw e;}
}
