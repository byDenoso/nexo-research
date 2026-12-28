import {readFile} from 'node:fs/promises';
import {test,expect} from '@playwright/test';
import observations from '../public/observations-2026-12-25.json' with {type:'json'};

test.use({reducedMotion:'reduce'});
for (const lang of ['pt','en']) {
  const pt = lang === 'pt';
  test(lang+' · orbital model follows the deep link and projects the same radii',async({page})=>{
    await page.goto('/'+lang+'#week');
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    await page.locator('#week-display a[href$="#orbital-lab"]').click();
    const lab = page.locator('#orbital-lab');
    await expect(lab).toBeInViewport();
    await expect(lab.locator('dd').last()).toHaveText(pt?'164,9 anos':'164.9 years');
    await lab.getByRole('button',{name:pt?'Júpiter':'Jupiter'}).click();
    await expect(lab.locator('dd').last()).toHaveText(pt?'11,9 anos':'11.9 years');
    const jupiter = lab.locator('[data-orbit="Jupiter"]');
    const original = await jupiter.getAttribute('transform');
    const years = lab.getByRole('slider').first();
    await years.press('ArrowRight');
    await expect(years).toHaveAttribute('aria-valuetext',pt?'1 ano':'1 year');
    await expect(jupiter).not.toHaveAttribute('transform',original!);
    await lab.getByRole('slider').last().press('Home');
    const radii = await lab.locator('ellipse').evaluateAll(els=>els.map(e=>[Number(e.getAttribute('rx')),Number(e.getAttribute('ry'))]));
    expect(radii).toEqual([52,95.8,192,300.7].map(r=>[r,r]));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
  });

  test(lang+' · pulse values, uncertainties, focus and keyboard selection agree',async({page})=>{
    await page.goto('/'+lang+'#latest');
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    const plot = page.locator('[data-burst]');
    await plot.locator('summary').click();
    const buttons = plot.getByRole('button');
    const fmt = (n:number)=>n.toFixed(2).replace('.',pt?',':'.');
    await buttons.first().press('Home');
    for(const [i,p] of observations.grb.matches.entries()) {
      if (i) await page.keyboard.press('ArrowRight');
      await expect(buttons.nth(i)).toBeFocused();
      await expect(buttons.nth(i)).toHaveAttribute('aria-pressed','true');
      const row=plot.locator('tbody tr[aria-current=true]');
      await expect(row.locator('td')).toHaveText(['+'+fmt(p.excess)+'%',fmt(p.low)+'–'+fmt(p.high)+'%']);
      await expect(plot.locator('output b')).toHaveText('+'+fmt(p.excess)+'%');
    }
    await page.keyboard.press('ArrowRight');
    await expect(buttons.first()).toBeFocused();
    await page.keyboard.press('End');
    await expect(buttons.last()).toBeFocused();
  });

  test(lang+' · DOI agrees with the downloaded preprint citation',async({page})=>{
    await page.goto('/'+lang+'/publications');
    const paper=page.locator('#pantheon-transition');
    const link=await paper.locator('a[href^="https://doi.org/"]').getAttribute('href');
    const download=page.waitForEvent('download');
    await paper.locator('a[download]').click();
    const file=await download;
    expect(file.suggestedFilename()).toBe('pantheon-transition.bib');
    const bib=await readFile(await file.path(),'utf8');
    expect(bib).toMatch(/^@unpublished/);
    expect(bib).toContain('note = {Preprint}');
    expect(bib).toContain('doi = {'+link!.split('doi.org/')[1]+'}');
  });
}

test('reduced motion never interpolates the previous viewport gutter',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
  await page.evaluate(()=>document.fonts.ready);
  await page.setViewportSize({width:320,height:844});
  const overflow=await page.evaluate(async()=>{
    const frames=[];
    for(let i=0;i<4;i++){
      await new Promise(requestAnimationFrame);
      frames.push(document.documentElement.scrollWidth-innerWidth);
    }
    return frames;
  });
  expect(overflow).toEqual([0,0,0,0]);
});
