import {expect, test, type Page} from '@playwright/test';
import {forceMainRenderer} from './desi-test-support';

test.use({launchOptions:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}});

async function swipeUp(page:Page, selector:string) {
  const canvas=page.locator(selector);
  await canvas.scrollIntoViewIfNeeded();
  const box=(await canvas.boundingBox())!;
  const x=box.x+box.width*.5, y=Math.min(box.y+box.height*.78,730);
  const before=await page.evaluate(()=>window.scrollY);
  const cdp=await page.context().newCDPSession(page);
  try {
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=6;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*20}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect.poll(()=>page.evaluate(initial=>window.scrollY-initial,before)).toBeGreaterThan(45);
  } finally {await cdp.detach();}
}

test('vertical touch scroll passes through inline 3D views on mobile',async({page,isMobile})=>{
  test.skip(!isMobile,'coarse touch viewport only');
  test.setTimeout(90_000);
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/pt/observatorio#estruturas');
  await page.getByRole('button',{name:'Ativar 3D'}).click();
  await expect(page.locator('.desi-stage')).toHaveAttribute('data-backend','webgl2',{timeout:30_000});
  await swipeUp(page,'.desi-stage canvas');
  await page.goto('/pt/observatorio');
  await page.locator('.cmb-stage canvas').scrollIntoViewIfNeeded();
  await expect(page.locator('#cmb').getByRole('button',{name:'Retomar rotação',exact:true})).toBeEnabled({timeout:20_000});
  await swipeUp(page,'.cmb-stage canvas');
  await page.goto('/pt/resultado-vivo');
  await page.getByRole('button',{name:'3D · BAO'}).click();
  await expect(page.locator('.bao-lab .experiment-viewport')).toHaveAttribute('data-scene-state','ready',{timeout:20_000});
  await swipeUp(page,'.bao-lab canvas');
  const value=page.locator('.bao-lab').getByRole('row',{name:/Δχ²/});
  await page.locator('.bao-lab').getByRole('slider',{name:'H₀ (km/s/Mpc)'}).press('End');
  await expect(value).not.toContainText('0,0000');
});

type SceneWindow=Window & {flowDraws?:number; slowScene?:boolean};

test('expansion clock continues without painting an offscreen 3D canvas, then resumes visible drawing',async({page,isMobile})=>{
  test.skip(!isMobile,'mobile viewport keeps controls visible while canvas leaves the viewport');
  await forceMainRenderer(page);
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const win=window as SceneWindow;
    win.flowDraws=0;
    for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'] as const){
      const original=WebGL2RenderingContext.prototype[name];
      // Keep the browser overloads intact and count only the expansion canvas.
      WebGL2RenderingContext.prototype[name]=function(this:WebGL2RenderingContext,...args:unknown[]){
        if(this.canvas instanceof HTMLCanvasElement && this.canvas.closest('.expansion-story')) win.flowDraws!++;
        Reflect.apply(original,this,args);
      };
    }
  });
  await page.goto('/pt/resultado-vivo#expansao-em-etapas');
  const story=page.locator('#expansao-em-etapas'), canvas=story.locator('canvas');
  await story.getByRole('button',{name:'3D · Volume'}).click();
  await expect(story.locator('.experiment-viewport')).toHaveAttribute('data-scene-state','ready',{timeout:20_000});
  await story.getByRole('button',{name:'Reproduzir',exact:true}).click();
  await canvas.evaluate(node=>window.scrollBy({top:node.getBoundingClientRect().bottom+60,behavior:'instant'}));
  await expect.poll(()=>canvas.evaluate(node=>node.getBoundingClientRect().bottom)).toBeLessThan(0);
  // Read after the visibility observer has settled, before measuring actual work.
  await page.waitForTimeout(250);
  const previous=await page.evaluate(()=>({draws:(window as SceneWindow).flowDraws, text:document.querySelector('.expansion-story tbody')?.textContent}));
  await page.waitForTimeout(450);
  expect(await page.evaluate(()=>(window as SceneWindow).flowDraws)).toBe(previous.draws);
  await expect(story.locator('tbody')).not.toHaveText(previous.text!);
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(()=>page.evaluate(()=>(window as SceneWindow).flowDraws!)).toBeGreaterThan(previous.draws!);
  await story.getByRole('button',{name:'Pausar',exact:true}).click();
});

test('DESI adaptive motion restores full static resolution when paused',async({page,isMobile})=>{
  test.skip(!isMobile,'mobile backing store regression');
  test.setTimeout(60_000);
  await forceMainRenderer(page);
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const draw=WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays=function(mode,first,count){
      if((window as SceneWindow).slowScene && this.canvas instanceof HTMLCanvasElement && this.canvas.closest('.desi-stage')) {
        // Deterministic workload forcing the existing adaptive renderer into
        // its slow path, not a synthetic benchmark of actual device FPS.
        const until=performance.now()+26;
        while(performance.now()<until) { /* controlled delay */ }
      }
      draw.call(this,mode,first,count);
    };
  });
  await page.goto('/pt/observatorio#estruturas');
  await page.getByRole('button',{name:'Ativar 3D'}).click();
  const stage=page.locator('.desi-stage'), canvas=stage.locator('canvas');
  await expect(stage).toHaveAttribute('data-backend','webgl2',{timeout:30_000});
  await expect(stage).toHaveAttribute('data-renderer','main');
  await canvas.scrollIntoViewIfNeeded();
  const full=await canvas.evaluate(n=>(n as HTMLCanvasElement).width);
  await page.evaluate(()=>{(window as SceneWindow).slowScene=true;});
  await page.locator('.desi-observatory').getByRole('button',{name:'Retomar rotação',exact:true}).click();
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(()=>canvas.evaluate(n=>(n as HTMLCanvasElement).width),{timeout:15_000}).toBeLessThan(full);
  await page.evaluate(()=>{(window as SceneWindow).slowScene=false;});
  await page.locator('.desi-observatory').getByRole('button',{name:'Pausar rotação',exact:true}).click();
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(()=>canvas.evaluate(n=>(n as HTMLCanvasElement).width)).toBe(full);
});
