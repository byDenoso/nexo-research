import {expect,test} from '@playwright/test';

for(const locale of ['pt','en']){
  test('reading flow keeps the atlas and opens working content inline in '+locale,async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    const base='/'+locale;
    await page.goto(base);
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    const stream=page.locator('[data-stream]');
    const hero=await page.locator('#sky-plate').elementHandle();
    await page.locator('[data-results-cta]').click();
    await expect(page.locator('#latest-title')).toBeInViewport();
    const plot=page.locator('[data-burst]');
    await expect(plot.locator('button')).toHaveCount(6);
    for(const button of await plot.getByRole('button').all()){
      const label=await button.innerText();
      await expect(button).toHaveAccessibleName(new RegExp('^'+(locale==='pt'?'Perfil ':'Profile ')+label+' ·'));
    }
    await plot.locator('button').last().press('Enter');
    await expect(plot.locator('output b')).toHaveText(locale==='pt'?'+5,64%':'+5.64%');
    await page.locator('[aria-controls="sky-plate week-display"]').nth(1).click();
    await page.locator('[data-study-link]').click();
    const inline=stream.locator('[data-reading-slot]');
    await expect(inline.locator('#week-findings')).toBeVisible();
    await expect(inline).toBeInViewport();
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(inline.locator('[data-chart]')).toHaveAttribute('data-chart','quadruples');
    await inline.locator('[data-chart] button').last().click();
    await expect(inline.locator('[role="status"] b')).toHaveText(locale==='pt'?'47,4%':'47.4%');
    await page.goBack();
    await expect(inline).toHaveCount(0);
    await expect(page.locator('#sky-plate [data-field="quadruples"]')).toHaveCount(1);
    await page.locator('#observing-plate').scrollIntoViewIfNeeded();
    await page.locator('#observing-notes a').click();
    await expect(inline.locator('#estruturas')).toBeInViewport({timeout:12000});
    await inline.locator('.reading-close a').click();
    await expect(inline).toHaveCount(0);
    await expect(page.locator('#observing-title')).toBeInViewport();
    expect(await hero!.evaluate(e=>e.isConnected)).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
  });
}

test('the archive extends on scroll without pagination or repeated records',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/pt');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
  const records=page.locator('#archive>ol>li');
  await expect(records).toHaveCount(5);
  await page.locator('#archive>ol').evaluate(e=>e.scrollIntoView({block:'end'}));
  await expect.poll(()=>records.count()).toBeGreaterThanOrEqual(13);
  const href=await records.nth(8).locator('a').getAttribute('href');
  await records.nth(8).locator('a').click();
  await expect(page.locator('#archive [data-reading-slot] h1')).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(href);
  await page.goBack();
  await expect(records.nth(8)).toBeInViewport();
  await expect(page.locator('[data-reading-slot]')).toHaveCount(0);
  const total=await page.request.get('/pt/archive.json').then(r=>r.json()).then(r=>r.length);
  for(let n=await records.count();n<total;n=await records.count()){
    await records.last().evaluate(e=>e.scrollIntoView({block:'end'}));
    await expect.poll(()=>records.count()).toBeGreaterThan(n);
  }
  const links=await records.locator('a').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
  expect(new Set(links).size).toBe(total);
  await expect(page.locator('#archive>div button')).toHaveCount(0);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(page.locator('footer')).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
