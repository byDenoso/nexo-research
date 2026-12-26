import {expect,test} from '@playwright/test';

for(const locale of ['pt','en']){
  test('the '+locale+' atlas loads document styles on demand',async({page,isMobile})=>{
    await page.goto('/'+locale);
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    const bytesFor=(suffix:string)=>page.evaluate(ext=>performance.getEntriesByType('resource')
      .filter(r=>new URL(r.name).pathname.endsWith(ext))
      .reduce((sum,r)=>sum+(r as PerformanceResourceTiming).decodedBodySize,0),suffix);
    const first=await bytesFor('.css');
    // The combined study and atlas styles used to exceed 340 KiB before compression.
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(190*1024);
    // Keep the editorial dictionary out of the navigation bundle.
    expect(await bytesFor('.js')).toBeLessThan(640*1024);
    await expect(page.locator('#sky-plate canvas')).toHaveCount(0);
    await page.locator('#archive a[href="/'+locale+'/results"]').click();
    const catalogue=page.locator('[data-reading-slot] .nx-catalogue-head');
    await expect(catalogue).toBeVisible();
    await expect.poll(()=>bytesFor('.css')).toBeGreaterThan(first);
    await expect(catalogue.locator('dl')).toHaveCSS('display',isMobile?'flex':'grid');
  });

  test('the '+locale+' field and profile markers settle on the selected data',async({page,isMobile})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/'+locale);
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    for(const [target,index,marker] of [
      ['[aria-controls="sky-plate week-display"]',2,'::after'],
      ['[data-burst] button',4,'::before'],
    ] as const){
      const button=page.locator(target).nth(index);
      if(isMobile)await button.tap();else await button.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect.poll(()=>button.evaluate((node,pseudo)=>{
        const group=node.parentElement!;
        const x=new DOMMatrixReadOnly(getComputedStyle(group,pseudo).transform).m41;
        return Math.abs(group.getBoundingClientRect().left+x-node.getBoundingClientRect().left);
      },marker)).toBeLessThan(1);
    }
  });
}
