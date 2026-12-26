import {expect, test} from '@playwright/test';

test.beforeEach(async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/pt');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
});

test('the cursor opens a gap in the belt, then releases the original plate',async({page})=>{
  const plate=page.locator('#sky-plate');
  const image=plate.locator('img');
  const original=await image.evaluate(async node=>{const img=node as HTMLImageElement;await img.decode();return img.currentSrc;});
  await expect(plate.locator('canvas')).toHaveCount(0);
  await image.hover();
  const layer=plate.locator('canvas');
  await expect(layer).toBeVisible();
  const bounds=(await layer.boundingBox())!;
  // Count bright pixels in an annulus outside the crosshair, inside the wake.
  const samples=()=>layer.evaluate(c=>{
    const node=c as HTMLCanvasElement;
    const w=node.width,h=node.height;
    const data=node.getContext('2d')!.getImageData(0,0,w,h).data;
    let n=0;
    for(let y=Math.floor(h*.5-w*.063);y<h*.5+w*.063;y++)
      for(let x=Math.floor(w*.68);x<w*.81;x++){
        const r2=(x-w*.745)**2+(y-h*.5)**2;
        if(r2>(w*.035)**2&&r2<(w*.061)**2&&data[(y*w+x)*4+2]!>100)n++;
      }
    return n;
  });
  await expect.poll(samples).toBeGreaterThan(24);
  const before=await samples();
  await page.mouse.move(bounds.x+bounds.width*.745,bounds.y+bounds.height*.5);
  await expect.poll(samples).toBeLessThan(before*.2);
  await page.mouse.move(2,2);
  await expect(layer).toHaveCount(0);
  expect(await image.evaluate(node=>(node as HTMLImageElement).currentSrc)).toBe(original);
  await image.click();
  await expect(page.locator('dialog[open] img').first()).toHaveAttribute('src','/imagery/tno-belt.webp');
  await expect(page.locator('dialog canvas')).toHaveCount(0);
});

test('playback follows the selected field and stops for reduced motion',async({page,isMobile})=>{
  const button=page.locator('[data-hero] button[aria-controls="sky-plate"]');
  const tabs=page.locator('[aria-controls="sky-plate week-display"]');
  if(isMobile)await button.tap();else await button.press('Enter');
  await expect(button).toHaveAccessibleName('Parar animação');
  for(const [i,id] of ['tnos','quadruples','dusty-giants','compact-red','desi'].entries()){
    if(i)await tabs.nth(i).press('Enter');
    await expect(page.locator(`#sky-plate [data-field="${id}"][data-running] canvas`)).toBeVisible();
    await expect(page.locator('#sky-plate canvas')).toHaveCount(1);
  }
  await button.press('Space');
  await expect(page.locator('#sky-plate canvas')).toHaveCount(0);
  await button.press('Space');
  await expect(page.locator('#sky-plate canvas')).toBeVisible();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(button).toBeHidden();
  await expect(page.locator('#sky-plate canvas')).toHaveCount(0);
  await page.locator('#sky-plate img').hover();
  await expect(page.locator('#sky-plate canvas')).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(button).toHaveAccessibleName('Animar campo');
});

test('study readouts follow touch, hover and focus without losing candidate counts',async({page,isMobile})=>{
  for(const [i,values] of [['74,2%','13,6%','12,1%'],['52,6%','47,4%'],['38,6','0,9','1,3'],['4,64','8,84']].entries()){
    await page.locator('button[aria-controls="week-display"]').nth(i).click();
    const chart=page.locator('#week-display [data-chart]');
    const button=chart.locator('button');
    await expect(button).toHaveCount(values.length);
    for(const [j,value] of values.entries()){
      if(isMobile)await button.nth(j).tap();else await button.nth(j).hover();
      await expect(chart.getByRole('status').locator('b')).toHaveText(value);
      await expect(button.nth(j)).toHaveAttribute('aria-pressed','true');
    }
    await button.first().focus();
    await expect(chart.getByRole('status').locator('b')).toHaveText(values[0]!);
    if(i<2){
      const counts=await chart.locator('button svg').evaluateAll(elements=>elements.map(element=>{
        const svg=element as SVGSVGElement;
        const point=svg.createSVGPoint(),paths=Array.from(svg.querySelectorAll('path'));
        let count=0;
        for(point.y=5;point.y<svg.viewBox.baseVal.height;point.y+=10)
          for(point.x=5;point.x<svg.viewBox.baseVal.width;point.x+=10)
            if(paths.some(path=>path.isPointInFill(point)))count++;
        return count;
      }));
      expect(counts).toEqual(i?[575,519]:[49,9,8]);
    }
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('[data-chart] [aria-hidden] span').first()).toHaveCSS('animation-name','none');
});

test('observatory magnifier operates independently of the home field and is released on a map change',async({page})=>{
  const maps=page.locator('[aria-labelledby="observing-title"]');
  await maps.getByRole('button',{name:'Planck'}).click();
  await maps.getByRole('button',{name:'Percorrer mapa com lupa'}).click();
  await expect(maps.locator('canvas')).toBeVisible();
  await expect(page.locator('#sky-plate canvas')).toHaveCount(0);
  await maps.getByRole('button',{name:'ACT × SPT'}).click();
  await expect(maps.locator('canvas')).toHaveCount(0);
  await expect(maps.getByRole('img')).toHaveAccessibleName('ACT × SPT');
});


test('only the emphasis repeats when leaving a dot group',async({page,isMobile})=>{
  const chart=page.locator('[data-chart="tnos"]');
  await chart.scrollIntoViewIfNeeded();
  await expect(chart).toHaveAttribute('data-shown','');
  const group=chart.locator('button').first();
  const row=group.locator('svg path').first();
  await expect(row).toHaveCSS('animation-name',/plot/);
  await group.focus();
  await expect(row).toHaveCSS('animation-name',/plot.*illuminate/);
  await expect.poll(()=>row.evaluate(e=>getComputedStyle(e).clipPath)).toBe('none');
  await chart.locator('button').last().focus();
  expect(await row.evaluate(e=>getComputedStyle(e).clipPath)).toBe('none');
  const tile=page.locator('a[data-image] svg[viewBox="-44 -44 88 88"]').first();
  if(isMobile) await page.locator('a[data-image]').first().focus();
  else await page.locator('a[data-image] img').first().hover({position:{x:45,y:35}});
  await expect(tile).toHaveCSS('opacity','1');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(tile).toHaveCSS('opacity','0');
});

test('a finger clears both sides of the belt without play, zoom or a plate change',async({page,isMobile})=>{
  test.skip(!isMobile,'Touchscreen input');
  const cdp=await page.context().newCDPSession(page);
  const image=page.locator('#sky-plate img');
  await image.evaluate(async e=>{await (e as HTMLImageElement).decode();await document.fonts.ready;});
  const box=(await image.boundingBox())!;
  const w=Math.min(box.width,box.height*1800/1160);
  const cy=box.y+box.height/2;
  const cx=box.x+box.width/2;
  const touch=(type:'touchStart'|'touchMove'|'touchEnd',x=0,y=0)=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:type==='touchEnd'?[]:[{x:cx+w*x,y:cy+w*y}]
  });
  const layer=page.locator('#sky-plate [data-field="tnos"] canvas');
  function pixels(side:number){
    return layer.evaluate((el,side)=>{
      const canvas=el as HTMLCanvasElement;
      const w=canvas.width,h=canvas.height;
      const data=canvas.getContext('2d')!.getImageData(0,0,w,h).data;
      let count=0;
      for(let y=Math.floor(h/2-.065*w);y<h/2+.065*w;y++)
        for(let x=Math.floor(w*(.5+side-.065));x<w*(.5+side+.065);x++){
          const radius=Math.hypot(x/w-.5-side,(y-h/2)/w);
          if(radius>.035&&radius<.06&&data[4*(y*w+x)+2]!>110)count++;
        }
      return count;
    },side);
  }
  const scroll=await page.evaluate(()=>scrollY);
  await touch('touchStart');
  await expect(layer).toBeVisible();
  await expect.poll(()=>pixels(.245)).toBeGreaterThan(12);
  const before=await pixels(.245);
  for(let i=1;i<=7;i++)await touch('touchMove',i*.035,0);
  await expect.poll(()=>pixels(.245)).toBeLessThan(before*.2);
  const left=await pixels(-.245);
  expect(left).toBeGreaterThan(12);
  for(let i=1;i<=14;i++)await touch('touchMove',.245-i*.035,Math.sin(Math.PI*i/14)*.14);
  await expect.poll(()=>pixels(-.245)).toBeLessThan(left*.2);
  await expect.poll(()=>pixels(.245)).toBeGreaterThan(before*.7);
  await touch('touchEnd');
  await expect(layer).toHaveCount(0);
  expect(await page.evaluate(()=>scrollY)).toBe(scroll);
  await image.tap();
  await expect(layer).toBeVisible();
  await expect(layer).toHaveCount(0);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('#sky-plate [data-field="tnos"]')).toHaveCount(1);
  await expect(page.getByRole('button',{name:'Animar campo'})).toBeVisible();
  const caption=(await page.locator('#field-caption').boundingBox())!;
  await touch('touchStart',0,(caption.y+12-cy)/w);
  for(let i=1;i<=8;i++)await touch('touchMove',0,(caption.y+12-cy-i*22)/w);
  await touch('touchEnd');
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(scroll+50);
});
