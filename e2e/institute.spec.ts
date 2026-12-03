import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {expect, test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the illustrative models switch between expansion and a movable spectral line', async ({page}) => {
  await page.goto('/pt/data#observable-models');
  const atlas = page.locator('#observable-models');
  const view = atlas.getByLabel('Visualização');
  await expect(view.locator('option')).toHaveCount(2);
  await expect(atlas.locator('path.atlas-line')).toHaveCount(2);
  await view.selectOption('spectrum');
  const slider = atlas.getByRole('slider');
  await slider.focus();
  await page.keyboard.press('End');
  await expect(atlas).toContainText('1.312,56 nm');
  const audit = await new AxeBuilder({page}).include('#observable-models').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  expect(audit.violations.map(v => v.id)).toEqual([]);
});

test('measure the cover and its results navigation in Chromium', async ({page}, info) => {
  const require = createRequire(import.meta.url);
  const vitals = readFileSync(require.resolve('next/dist/compiled/web-vitals'), 'utf8');
  await page.addInitScript({content: `(function(){const __dirname="",module={exports:{}};${vitals}
    window.nexoLab={};for(const name of ['LCP','INP','CLS'])module.exports['on'+name](
      m=>{window.nexoLab[name]=m.value;},{reportAllChanges:true,durationThreshold:16});})();`});
  await page.goto('/pt');
  await page.waitForLoadState('networkidle');
  const primaryAction = page.locator('[data-results-cta]');
  await expect(primaryAction).toHaveAccessibleName('Explorar resultados');
  await primaryAction.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await page.waitForFunction(() => Object.hasOwn((window as Window & {nexoLab?: object}).nexoLab ?? {}, 'LCP'));
  const metrics = await page.evaluate(() => (window as Window & {nexoLab?: unknown}).nexoLab);
  console.log('NEXO lab sample', info.project.name, JSON.stringify(metrics));
  await info.attach('lab-sample.json', {body: JSON.stringify(metrics), contentType: 'application/json'});
  await primaryAction.click();
  await expect(page).toHaveURL(/\/pt\/results$/);
  const header = page.locator('.site-header');
  const menu = header.locator('.site-menu > summary');
  if (await menu.isVisible()) await menu.click();
  const menuPanel = header.locator('.site-menu-panel');
  await expect(menuPanel.getByRole('link', {name: 'Explorar resultados', exact: true})).toHaveAttribute('href', '/pt/results');
  await expect(menuPanel.getByRole('link', {name: 'Publicações', exact: true})).toHaveCount(0);
});

test('atlas chapters, research selection and persistent catalogue sort',async({page})=>{
  await page.goto('/pt');
  await page.getByRole('navigation',{name:'Explore o NEXO'}).getByRole('link',{name:/Observatórios/}).click();
  await expect(page).toHaveURL(/observatorio#estruturas$/);
  await expect(page.locator('#estruturas')).toBeVisible();
  await page.goto('/pt/research');
  await page.getByLabel('Tema',{exact:true}).selectOption('expansion');
  await expect(page.locator('.research-question[id="expansion"]')).toBeVisible();
  await expect(page.locator('.research-question[id="galaxies"]')).toHaveCount(0);
  await page.getByLabel('Evidência no catálogo').selectOption({index:1});
  await page.goto('/pt/results');await page.getByLabel('Ordenar por').selectOption('title');
  await expect(page).toHaveURL(/sort=title/);await page.reload();await expect(page.getByLabel('Ordenar por')).toHaveValue('title');
});
