import {test, expect, type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';

async function visit(page: Page, route: string) {
  await page.goto(route);
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
}

test('the DESI plate zooms without changing the field and returns focus, then opens a different observation',async({page})=>{
  await visit(page,'/pt');
  await page.getByRole('button',{name:'DESI',exact:true}).click();
  const open=page.getByRole('button',{name:'Ampliar campo'});
  await open.focus();
  await open.press('Enter');
  const dialog=page.getByRole('dialog',{name:'DESI DR1'});
  const image=dialog.getByRole('region').locator('img');
  await expect(image).toHaveAttribute('src','/imagery/desi-hero.jpg');
  const original=await image.evaluate(async el=>{
    await (el as HTMLImageElement).decode();
    return [el.clientWidth,el.clientHeight];
  });
  await dialog.getByRole('button',{name:'4×'}).click();
  // On wide screens the initial plate is height-limited, on phones width-limited.
  await expect.poll(()=>image.evaluate((el,[w,h])=>
    Math.max(Math.abs(el.clientWidth/w!-4),Math.abs(el.clientHeight/h!-4)),original)).toBeLessThan(.05);
  const active=dialog.locator('[aria-pressed=true]');
  await expect(active).toHaveCSS('color','rgb(5, 19, 45)');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  const section=page.locator('section[aria-labelledby="observing-title"]');
  await section.getByRole('button',{name:'Planck'}).click();
  await expect(section.getByRole('link')).toHaveAttribute('href','/pt/observatorio#cmb');
  await expect(section.getByRole('img')).toHaveAttribute('src',/planck-preview/);
  await expect(page.locator('main video,main canvas')).toHaveCount(0);
});

test('search suggestions, unambiguous acronyms, campaign recovery and direct analysis IDs',async({page,isMobile})=>{
  await visit(page,'/pt/results');
  const input=page.locator('.nx-search input');
  await input.fill('pl');
  const planck=page.locator('.search-options button').filter({hasText:'Planck'});
  if(isMobile) await planck.tap();
  else {
    await input.press('ArrowDown');
    await expect(planck).toBeFocused();
    await planck.press('Enter');
  }
  await expect(input).toHaveValue('Planck');
  await input.fill('ACT');
  await expect(page.locator('.nx-question-index>li')).toHaveCount(1);
  await expect(page.locator('#catalogue-count')).toContainText('2 registros');
  if(isMobile) await expect(page.locator('#question-map')).toBeHidden();
  await page.locator('.language-switch').click();
  await expect(page).toHaveURL(/\/en\/results\?q=ACT$/);
  await expect(page.locator('#catalogue-count')).toContainText('1 of 17');
  await input.fill('Gaia');
  await expect(page.locator('.site-matches a[href="/en/campaigns/m31"]')).toBeVisible();
  await input.fill('t-05ae703af393');
  await page.locator('.exact-run').click();
  await expect(page).toHaveURL(/redshift-sensitivity-des-sn5yr-and-union3$/);
  await expect(page.locator('.record-back')).toHaveAttribute('href',/q=t-05ae703af393$/);
});

test('a pinned map reading remains visible over a short mobile viewport',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page,'/pt/results');
  const toggle=page.locator('[aria-controls="question-map"]');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await toggle.click();
  const last=page.locator('[aria-controls="map-reading"]').last();
  await last.scrollIntoViewIfNeeded();
  await last.click();
  await expect(last).toHaveAttribute('aria-pressed','true');
  const link=page.locator('#map-reading a');
  await expect.poll(()=>link.evaluate(node=>{
    const {top,left,bottom,height}=node.getBoundingClientRect();
    const bar=document.querySelector('.results-filters')!.getBoundingClientRect();
    return top>=bar.bottom-1 && bottom<=innerHeight && node.contains(document.elementFromPoint(left+16,top+height/2));
  })).toBe(true);
  const href=await link.getAttribute('href');
  await last.press('Shift+Tab');
  await expect(link).toHaveAttribute('href',href!);
});

test('the Atlas keeps its search across locales and reload',async({page})=>{
  await visit(page,'/pt/conhecimento');
  const input=page.locator('.nx-explore-tools input');
  await input.fill('supernovas');
  await expect(page.locator('.nx-explore-feedback')).toContainText('2 de 5');
  await page.locator('.language-switch').click();
  await expect(page).toHaveURL(/\/en\/knowledge\?q=supernovas$/);
  await page.reload();
  await expect(input).toHaveValue('supernovas');
  await expect(page.locator('.nx-explore-feedback')).toContainText('2 of 5');
});

test('the comparison keeps the same fit scale, sign and missing values',async({page})=>{
  await visit(page,'/pt/results/t-05ae703af393');
  const guide=page.locator('.cut-guide');
  const lengths=()=>page.locator('.nx-plot-track span').evaluateAll(ns=>ns.map(n=>n.getAttribute('style')));
  const before=await lengths();
  await expect(guide.locator('b')).toHaveText(['-94,2%','-54,0%']);
  await guide.getByRole('button',{name:'Corte 2'}).click();
  await expect(guide.locator('b')).toHaveText(['+35,9%','-1,9%']);
  await guide.getByRole('button',{name:'Corte 3'}).click();
  await expect(guide.locator('b')).toHaveText(['+15,4%','Sem ajuste']);
  await expect(page.locator('.nx-plot-emphasis')).toContainText('Sem ajuste');
  expect(await lengths()).toEqual(before);
  const original=page.locator('[data-figure-id="summary-c7413e76c9dc102d8217-1"]');
  await page.getByText('Ler a pergunta e as condições do registro original').click();
  await expect(original).toBeVisible();
  await expect(original.locator('[role=status]')).toContainText('94 %');
});

test('two DESI figures have independent publication files and embedded provenance',async({page,browserName})=>{
  await visit(page,'/pt/results/mapa-tridimensional-do-desi-dr1-e-efeitos-de-selecao');
  const tools=page.locator('.record-figure .figure-tools');
  await expect(tools).toHaveCount(2);
  if (browserName!=='chromium') return;
  for (const i of [0,1]) {
    const id='summary-c5ade784fdfd64792a7c-'+(i+1);
    for (const kind of ['SVG','PNG']) {
      const [d]=await Promise.all([page.waitForEvent('download'),tools.nth(i).getByRole('button',{name:kind}).click()]);
      expect(d.suggestedFilename()).toBe('NEXO-T-9537693865ff-'+id+'.'+kind.toLowerCase());
      const file=await readFile(await d.path());
      if (kind==='SVG') {
        expect(file.toString()).toContain(id);
        expect(file.toString()).toContain('T-9537693865ff');
        expect(file.toString()).toContain('NEXO Research Institute');
      } else expect(file.readUInt32BE(16)).toBe(3360);
    }
  }
});

test('Planck has a genuine print image even before the sphere loads',async({page})=>{
  await visit(page,'/pt/observatorio');
  const image=page.locator('.cmb-sheet img');
  await expect(image).toHaveAttribute('src',/planck-preview/);
  await page.emulateMedia({media:'print'});
  await expect(image).toBeVisible();
  await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThanOrEqual(960);
  await expect(page.locator('.cmb-stage')).toBeHidden();
});

test('model details have large touch targets in both investigation families',async({page})=>{
  for(const path of ['/pt/results/families/crescimento-com-expansao-fixa','/en/results/families/desi-dr1-tracers']){
    await visit(page,path);
    const control=page.locator('.family-chart-model summary');
    await expect(control.first()).toBeVisible();
    expect(await control.evaluateAll(ns=>Math.min(...ns.map(n=>n.getBoundingClientRect().height)))).toBeGreaterThanOrEqual(44);
  }
});

test('language switching keeps the method section in view without a URL fragment',async({page})=>{
  await visit(page,'/pt/results/t-05ae703af393');
  const method=page.locator('#method');
  await method.evaluate(el=>scrollTo({top:el.getBoundingClientRect().top+scrollY-115,behavior:'instant'}));
  const button=await page.locator('.language-switch').boundingBox();
  await page.mouse.click(button!.x+button!.width/2,button!.y+button!.height/2);
  await expect(page).toHaveURL(/\/en\/results\/redshift-sensitivity-des-sn5yr-and-union3$/);
  await expect.poll(()=>method.evaluate(el=>Math.abs(el.getBoundingClientRect().top-115))).toBeLessThan(42);
});
