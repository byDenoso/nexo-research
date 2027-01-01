import {expect, test} from '@playwright/test';

const ids = ['tnos', 'quadruples', 'dusty-giants', 'compact-red'];
for (const lang of ['pt','en']) {
  const pt = lang === 'pt';
  test(`${lang}: reference plates have their own zoom, caption and destination`, async ({page}) => {
    await page.goto('/'+lang);
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    const label = page.locator('#field-caption');
    await expect(label).toContainText('Minor Planet Center');
    await expect(label).toHaveAttribute('href','/'+lang+'/campaigns/tnos');
    await expect(page.locator('#sky-plate img')).toHaveAttribute('src','/imagery/tno-belt.webp');
    await expect.poll(()=>page.locator('#sky-plate img').evaluate(i=>(i as HTMLImageElement).currentSrc)).toMatch(/responsive\/tno-belt-(440|680|960|1280)\.webp$/);
    for (const [id,text,count] of [
      ['quadruples',pt?'Pares':'Pairs',pt?'1.094':'1,094'],
      ['dusty-giants',pt?'Gigantes':'Giants','41'],
      ['compact-red','Webb','14']
    ] as const) {
      await page.getByRole('button',{name:text,exact:true}).press('Enter');
      await expect(page.locator('[data-hero] p span[aria-hidden="false"]')).toContainText(count);
      await expect(page.locator('#week button[aria-pressed=true] strong')).toHaveText(count);
      await expect(label).toHaveAttribute('href','/'+lang+'/campaigns/'+id);
      await page.locator('#sky-plate img').evaluate(i=>(i as HTMLImageElement).decode());
    }
    await expect(label).toHaveAttribute('href','/'+lang+'/campaigns/compact-red');
    await expect(label).toContainText('JADES-GS-z14-0');
    await page.getByRole('button',{name:pt?'Ampliar campo':'Enlarge field'}).click();
    const dialog = page.getByRole('dialog',{name:'JWST · NIRCam'});
    await dialog.getByRole('button',{name:'2×'}).click();
    await expect(dialog.getByRole('region')).toHaveAttribute('data-zoom','2');
    await expect(dialog.getByRole('region').locator('img')).toHaveAttribute('src','/images/jades-gs-z14-0-field.jpg');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
  test(`${lang}: keyboard navigation keeps the visible field and study together`, async ({page,isMobile})=>{
    await page.setViewportSize(isMobile?{width:390,height:844}:{width:1366,height:768});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/'+lang);
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    await page.evaluate(()=>document.fonts.ready);
    const rail = page.locator('[aria-controls="sky-plate week-display"]');
    const link = page.locator('[data-study-link]');
    const position = async () => rail.first().evaluate(el=>el.getBoundingClientRect().top+scrollY);
    const origin=await position();
    await expect(page.locator('[data-hero] h2')).toHaveText(pt?'Além de Netuno':'Beyond Neptune');
    await expect(page.locator('#week-display')).toContainText(pt?'89,6%':'89.6%');
    await expect(page.locator('#week button strong').nth(isMobile?1:3)).toBeInViewport({ratio:1});
    await rail.first().focus();
    let lastTopic=0;
    for(const [key,i] of [['ArrowRight',1],['End',4],['ArrowLeft',3],['ArrowRight',4],['ArrowRight',0],['ArrowLeft',4],['Home',0]] as const) {
      await page.keyboard.press(key);
      await expect(rail.nth(i)).toBeFocused();
      await expect(rail.nth(i)).toHaveAttribute('aria-pressed','true');
      const target='/'+lang+(i===4?'/observatorio#estruturas':'/campaigns/'+ids[i]);
      await expect(link).toHaveAttribute('href',target);
      await expect(page.locator('#field-caption')).toHaveAttribute('href',target);
      if(i!==4) lastTopic=i;
      await expect(page.locator('#week-display a:not([href*=orbital-lab])')).toHaveAttribute('href','/'+lang+'/campaigns/'+ids[lastTopic]);
      expect(Math.abs(await position()-origin)).toBeLessThanOrEqual(1);
    }
    await link.click();
    await expect(page.locator('#week-findings')).toBeVisible();
  });

  test(`${lang}: four dated findings and campaign downloads`, async ({page,request}) => {
    await page.goto('/'+lang+'#week');
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    const choices=page.locator('#week button');
    await expect(choices.locator('strong')).toHaveText(['66',pt?'1.094':'1,094','41','14']);
    const patterns = [/49.+9.+8/,/575.+519/,pt?/3,86%.+0,09%.+0,13%/:/3\.86%.+0\.09%.+0\.13%/,pt?/1,70.+0,66/:/1\.70.+0\.66/];
    for (const [i,id] of ids.entries()) {
      const button=choices.nth(i);
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed','true');
      const panel=page.locator('#week-display');
      await expect(panel.locator('a:not([href*=orbital-lab])')).toHaveAttribute('href','/'+lang+'/campaigns/'+id);
      await expect(panel).toContainText(patterns[i]!);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
    }
    for(const id of ids) {
      await page.goto('/'+lang+'/campaigns/'+id);
      const section=page.locator('section[aria-labelledby="week-findings"]');
      await expect(section.locator('a[download][href$=".json"]')).toHaveAttribute('href','/astrophysics-2026-12-25.json');
      if(id==='tnos') await expect(section).toContainText(pt?'7 envios':'7 submissions');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
    }
    await page.goto('/'+lang+'/data');
    await expect(page.locator('#astrophysics a[download]')).toHaveCount(2);
    const csv=await request.get('/astrophysics-2026-12-25.csv');
    expect(csv.headers()['content-type']).toContain('text/csv');
    const table=await csv.text();
    expect(table).toContain('tnos,cfht,selected,66,candidates');
    expect(table).toContain('quadruples,all,selected,1094,candidates');
    expect(table).toContain('dusty-giants,rapidCloseBinary,sample_size,1134,stars');
    expect(table).toContain('compact-red,additionalSky,highest_model_mean_contaminants,0.66,sources');
    const json=await request.get('/astrophysics-2026-12-25.json');
    expect((await json.json()).period.through).toBe('2026-12-25');
  });
  test(`${lang}: campaign search distinguishes current findings from catalogue records`,async({page})=>{
    await page.goto('/'+lang+'/results');
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    await expect(page.locator('#week a')).toHaveCount(4);
    for (const [i,key] of ['MPC','OGLE','WISE','JWST'].entries()) {
      await page.locator('.nx-search input').fill(key);
      await expect(page.locator('#week')).toBeHidden();
      await expect(page.locator('.site-matches a[href="/'+lang+'/campaigns/'+ids[i]+'"]')).toBeVisible();
    }
    await page.locator('.nx-search input').fill('');
    await expect(page.locator('#week a')).toHaveCount(4);
  });
}
test.describe('static reading',()=>{
  test.use({javaScriptEnabled:false});
  test('four working study links without JavaScript',async({page})=>{
    await page.goto('/pt');
    await expect(page.locator('#week button').first()).toBeHidden();
    for(const id of ids) await expect(page.locator('#week noscript a[href="/pt/campaigns/'+id+'"]')).toBeVisible();
    await page.locator('#week noscript a[href="/pt/campaigns/tnos"]').click();
    await expect(page.locator('#week-findings')).toBeVisible();
  });
});
