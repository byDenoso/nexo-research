import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';

test.use({reducedMotion:'reduce'});
test('search, map, sorting, persistent URL and return from a question', async({page})=>{
  await page.goto('/pt/results');
  const map=page.locator('#question-map');
  if ((page.viewportSize()?.width??0)<800) await page.locator('[aria-controls="question-map"]').click();
  await expect(map).toBeVisible();
  const point=map.getByRole('button').last();
  await point.click();
  await expect(point).toHaveAttribute('aria-pressed','true');
  const box=page.getByRole('searchbox');
  await box.fill('Planck');
  await expect(map).toBeHidden();
  const sort=page.getByLabel('Ordenar por');
  if(!(await sort.isVisible())) await page.locator('.journal-toggle').click();
  await sort.selectOption('runs');
  await expect(page).toHaveURL(/sort=runs&q=Planck/);
  await page.locator('.nx-question-index h3 a').first().click();
  await expect(page).toHaveURL(/results\/families\//);
  await page.getByRole('link',{name:/Voltar à busca/}).first().click();
  await expect(box).toHaveValue('Planck');
  await expect(sort).toHaveValue('runs');
  await box.fill('xyz987novalues');
  const total = await page.locator('.nx-catalogue-head dd').first().innerText();
  await expect(page.locator('#catalogue-count')).toContainText(`0 de ${total} perguntas exibidas`);
  await page.locator('.journal-clear').click();
  await expect(box).toHaveValue('');
});
test('legacy route, reading modes, series, lossless metadata and raster output', async({page})=>{
  await page.goto('/pt/results/t-05ae703af393');
  await expect(page).toHaveURL(/sensibilidade-ao-redshift/);
  const mode=page.getByRole('button',{name:'Leitura técnica'});
  await mode.click();
  await expect(mode).toHaveAttribute('aria-pressed','true');
  await page.locator('.nx-plot-legend button').last().click();
  await page.locator('.nx-plot-track').last().focus();
  await expect(page.locator('.plot-reading')).toContainText('Sem ajuste');
  for(const format of ['SVG','PNG']){
    const [file]=await Promise.all([page.waitForEvent('download'),page.locator('.nx-plot .figure-tools').getByRole('button',{name:format}).click()]);
    const bytes=await readFile(await file.path());
    if(format==='SVG'){
      const xml=bytes.toString();
      expect(xml).toContain('Sem ajuste');
      expect(xml).toContain('95bd99da855f');
      expect(xml).toContain('https://nexoresearch.org/pt/results/');
      expect(xml).not.toMatch(/Infinity|NaN|undefined/);
    }
    expect((await sharp(bytes).metadata()).width).toEqual(format==='SVG'?1120:3360);
  }
  const [model]=await Promise.all([page.waitForEvent('download'),page.locator('#expansion-models').getByRole('button',{name:'PNG'}).click()]);
  expect((await sharp(await model.path()).metadata()).width).toBe(3360);
});
test('observatory selection, filters, focus and fullscreen fallback', async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined}));
  await page.goto('/pt/observatorio');
  const f=page.locator('.desi-observatory');
  await f.locator('.desi-activate').click();
  await expect(f).toHaveAttribute('data-mode','live',{timeout:15000});
  await f.locator('.desi-stage').press('Enter');
  await expect(f.getByRole('status').filter({hasText:'z ='})).toContainText('Mpc');
  await f.getByRole('button',{name:/Controles/}).click();
  await expect(f.locator('.desi-layers')).toBeHidden();
  await f.getByRole('button',{name:'Tela cheia'}).click();
  await expect(f).toHaveAttribute('aria-modal','true');
  await page.keyboard.press('Escape');
  await expect(f).not.toHaveAttribute('aria-modal','true');
  const cmb=page.locator('.cmb-sphere');
  await cmb.getByRole('button',{name:'Tela cheia'}).click();
  await expect(cmb).toHaveAttribute('data-wide','true');
  await page.keyboard.press('Escape');
  await expect(cmb).toHaveAttribute('data-wide','false');
});
test('the home chart preserves both simulation counts and the original source',async({page})=>{
  await page.goto('/pt');
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#main .figure-tools').getByRole('button',{name:'SVG'}).first().click()]);
  const xml=await readFile(await file.path(),'utf8');
  expect(xml).toContain('10.5281/zenodo.23934478');
  expect(xml).toContain('"value":6480');
  expect(xml).toContain('"value":3520');
  await page.locator('a[href="/pt/observatorio#estruturas"]').first().click();
  await expect(page.locator('.desi-stage')).toBeVisible();
});
test('Resultado Vivo exports its static scene and exits focus mode',async({page})=>{
  await page.goto('/pt/resultado-vivo');
  const frame=page.locator('.experiment-frame').first();
  const [file]=await Promise.all([page.waitForEvent('download'),frame.getByRole('button',{name:'PNG',exact:true}).click()]);
  expect((await sharp(await file.path()).metadata()).width).toBe(3360);
  await frame.getByRole('button',{name:'Tela cheia'}).click();
  await expect(frame).toHaveAttribute('data-wide','true');
  await frame.getByRole('button',{name:'Sair da tela cheia'}).click();
  await expect(frame).toHaveAttribute('data-wide','false');
});
