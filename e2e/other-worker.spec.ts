import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {forceMainRenderer} from './desi-test-support';

test.use({launchOptions:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}});
async function png(page:Page, selector:string){
  const download=page.waitForEvent('download',{timeout:12000});
  await page.locator(selector).getByRole('button',{name:'Capturar figura'}).click();
  const file=await download;return readFile((await file.path())!);
}
async function diff(page:Page,a:Buffer,b:Buffer){return page.evaluate(async ([x,y])=>{
  async function decode(s:string){const raw=Uint8Array.from(atob(s),c=>c.charCodeAt(0));const image=await createImageBitmap(new Blob([raw],{type:'image/png'}));const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d')!;ctx.drawImage(image,0,0);image.close();return {width:c.width,height:c.height,data:ctx.getImageData(0,0,c.width,c.height).data};}
  const a=await decode(x!),b=await decode(y!);if(a.width!==b.width||a.height!==b.height)throw Error('PNG sizes differ');let diff=0,overOne=0,colors=new Set<number>();for(let i=0;i<a.data.length;i+=4){const x=a.data[i]!;colors.add(x);let maximum=0;for(let c=0;c<4;c++)maximum=Math.max(maximum,Math.abs(a.data[i+c]!-b.data[i+c]!));if(maximum)diff++;if(maximum>1)overOne++;}return {diff,overOne,colors:colors.size,width:a.width,height:a.height};
},[a.toString('base64'),b.toString('base64')]);}

async function backingPixels(canvas:ReturnType<Page['locator']>){
  // Read the native RGBA backing store, not Edge's compositor-dependent subpixel resampling.
  return Buffer.from(await canvas.evaluate((source:HTMLCanvasElement)=>{
    const copy=document.createElement('canvas');copy.width=source.width;copy.height=source.height;
    copy.getContext('2d')!.drawImage(source,0,0);return copy.toDataURL('image/png').split(',')[1]!;
  }),'base64');
}
test('CMB renders on worker and preserves the paused visible map',async({page,context,isMobile},testInfo)=>{
  test.setTimeout(80000);await page.emulateMedia({reducedMotion:'reduce'});
  const size={width:isMobile?390:1280,height:isMobile?844:900};await page.setViewportSize(size);
  await page.goto('/pt/observatorio');const canvas=page.locator('.cmb-stage canvas');await canvas.scrollIntoViewIfNeeded();await expect(canvas).toHaveAttribute('data-renderer','worker',{timeout:25000});await expect(page.locator('.cmb-sphere').getByRole('button',{name:'Retomar rotação',exact:true})).toBeEnabled();
  let image:Buffer;await expect.poll(async()=>{image=await backingPixels(canvas);return (await diff(page,image,image)).colors;},{timeout:15000}).toBeGreaterThan(30);
  await testInfo.attach('worker-composited',{body:await canvas.screenshot(),contentType:'image/png'});
  const fallback=await context.newPage();try{
    await fallback.emulateMedia({reducedMotion:'reduce'});await fallback.setViewportSize(size);await forceMainRenderer(fallback);
    // Preserve the fallback frame for native readback only in this test. Its shader and resolution are unchanged.
    await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext as (type:string,options?:WebGLContextAttributes)=>RenderingContext|null;Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{value:function(type:string,options?:WebGLContextAttributes){return original.call(this,type,type==='webgl2'?{...options,preserveDrawingBuffer:true}:options);}});});
    await fallback.goto('/pt/observatorio');const main=fallback.locator('.cmb-stage canvas');await main.scrollIntoViewIfNeeded();await expect(main).toHaveAttribute('data-renderer','main',{timeout:25000});await expect(fallback.locator('.cmb-sphere').getByRole('button',{name:'Retomar rotação',exact:true})).toBeEnabled();
    let parity:Awaited<ReturnType<typeof diff>>;await expect.poll(async()=>{parity=await diff(page,image!,await backingPixels(main));return parity.overOne/(parity.width*parity.height);},{timeout:15000}).toBeLessThan(.001);expect(parity!.colors).toBeGreaterThan(30);console.log('CMB native worker parity',JSON.stringify(parity!));
    await testInfo.attach('main-composited',{body:await main.screenshot(),contentType:'image/png'});
  }finally{await fallback.close();}
});

for(const fixture of [
  {kind:'flow',route:'/pt/resultado-vivo#expansao-em-etapas',panel:'#expansao-em-etapas',mode:'3D · Volume'},
  {kind:'bao',route:'/pt/resultado-vivo',panel:'.bao-lab',mode:'3D · BAO'},
  {kind:'sky',route:'/pt/data#atlas',panel:'#atlas',mode:'3D · Pantheon+'},
])test(`${fixture.kind} worker and fallback preserve camera and PNG`,async({page,context,isMobile})=>{
  test.setTimeout(120000);const size={width:isMobile?390:1280,height:isMobile?844:900};
  const fallback=await context.newPage();try{for(const [p,mode] of [[page,'worker'],[fallback,'main']] as const){await p.setViewportSize(size);await p.emulateMedia({reducedMotion:'reduce'});if(mode==='main')await forceMainRenderer(p);await p.goto(fixture.route);await p.getByRole('button',{name:fixture.mode,exact:true}).click();const panel=p.locator(fixture.panel);await expect(panel.locator('.experiment-viewport')).toHaveAttribute('data-scene-state','ready',{timeout:30000});if(mode==='worker')await expect(panel.locator('canvas')).toHaveAttribute('data-renderer','worker');if(fixture.kind==='flow')await panel.getByRole('button',{name:'Observação',exact:true}).click();}
    // Order captures without concurrent GPU loads; comparison uses decoded RGBA in the same environment.
    const x=await png(page,fixture.panel),y=await png(fallback,fixture.panel),r=await diff(page,x,y);console.log(fixture.kind+' worker parity',JSON.stringify(r));expect(r.colors).toBeGreaterThan(5);expect(r.overOne/(r.width*r.height)).toBeLessThan(.001);
    const angle=page.locator(fixture.panel).getByRole('slider',{name:'Rotação',exact:true});await angle.press('ArrowRight');await expect(angle).toHaveValue('36');const changed=await diff(page,x,await png(page,fixture.panel));expect(changed.overOne).toBeGreaterThan(5);
  }finally{await fallback.close();}
});
