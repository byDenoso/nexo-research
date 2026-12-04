import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';

test('the old expansion bookmark goes to the English experiment and preserves the address parameters', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/en?scenario=shortRuler#expansao-em-etapas');
  await expect(page).toHaveURL(/\/en\/live-result\?scenario=shortRuler#expansao-em-etapas$/);
  const experiment = page.getByRole('region', {name: 'What happens to light along the way?'});
  await expect(experiment).toBeVisible();
  await page.getByRole('button', {name:'Observation', exact:true}).click();
  await expect(experiment.locator('tbody')).toContainText('1,500 nm');
});

test('the page menu finds accented destinations, handles touch, Escape and direct navigation', async ({page,isMobile}) => {
  await page.setViewportSize({width:isMobile ? 295 : 1280, height:850});
  await page.goto('/pt/methods');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion', '');
  const menu = page.locator('details.site-menu');
  if (isMobile) await menu.locator('summary').tap();
  else await page.keyboard.press('Control+k');
  const search = menu.getByRole('searchbox', {name:'Filtrar páginas do menu'});
  if (!isMobile) await expect(search).toBeFocused();
  await search.fill('xyzzy');
  await expect(menu.getByRole('status')).toContainText('Nenhuma página encontrada.');
  await search.fill('observatorios');
  await expect(menu.getByRole('link')).toHaveCount(1);
  await expect(menu.getByRole('link')).toHaveAccessibleName('Observatórios');
  await search.fill('M31');
  await expect(menu.getByRole('link')).toHaveAttribute('href', '/pt/research/local-group');
  await search.fill('CAMB Next');
  await expect(menu.getByRole('link')).toHaveAttribute('href', '/pt/publications#camb-next');
  await search.press('Escape');
  await expect(menu.locator('summary')).toBeFocused();
  if (isMobile) await menu.locator('summary').press('Enter');
  else await page.keyboard.press('Meta+k');
  await expect(search).toHaveValue('');
  await search.fill('experimento expansao');
  const audit = await new AxeBuilder({page}).include('header.site-header').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  expect(audit.violations.map(v => v.id)).toEqual([]);
  await search.press('ArrowDown');
  await expect(menu.getByRole('link', {name:'Experimento de expansão'})).toBeFocused();
  await Promise.all([
    page.waitForURL('**/pt/resultado-vivo#expansao-em-etapas', {waitUntil:'load'}),
    page.keyboard.press('Enter'),
  ]);
  await expect(page.getByRole('region', {name:'O que acontece com a luz no caminho?'})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('the Pantheon+ atlas bookmarks show the suspension and historical assets return 404', async ({page, request, isMobile}) => {
  await page.setViewportSize({width: isMobile ? 295 : 1440, height: 850});
  for (const locale of ['pt', 'en']) {
    const response = await page.goto(`/${locale}/data#pantheon-volume`);
    expect(response?.status()).toBe(200);
    expect((await response!.text()).match(/1cb0fc37|Pantheon(?:\+|%2b)SH0ES\.dat/i)).toBeNull();
    const notice = page.locator('#atlas #pantheon-volume');
    await expect(notice.getByRole('heading')).toHaveText(locale === 'pt'
      ? 'Atlas Pantheon+ temporariamente indisponível' : 'Pantheon+ atlas temporarily unavailable');
    await expect(notice.getByRole('button')).toHaveCount(0);
    await expect(notice.getByRole('link')).toHaveAttribute('href', '#pantheon-provenance');
    const provenance = page.locator('#pantheon-provenance');
    await expect(provenance.locator('code')).toHaveText('9df8095e11d33541b95aebce2dfce9ddd95da970b7ed8bc403835cfce517128b');
    await expect(provenance.getByRole('link')).toHaveAttribute('href', 'https://github.com/tjhoyt/panplus_CorrectedLowZ/blob/59ccc4bbee7764094840477f5fee7b00d44ed645/Pantheon%2BSH0ES_HoytFixLowZbiasCorr.dat');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
  for (const path of ['/pantheon-positions.csv', '/images/pantheon-sky.svg', '/images/pantheon-volume.jpg']) {
    expect((await request.get(path)).status()).toBe(404);
  }
});

test('route navigation, document outline and the reading indicator follow user navigation', async ({page}) => {
  await page.goto('/pt/about');
  const outline=page.getByRole('navigation',{name:'Neste documento'});
  await outline.getByRole('link',{name:'Direção'}).click();
  await expect(outline.getByRole('link',{name:'Direção'})).toHaveAttribute('aria-current','location');
  await page.emulateMedia({reducedMotion:'no-preference'});
  const indicator=page.locator('.site-header');
  if (await page.evaluate(()=>CSS.supports('animation-timeline','scroll(root block)'))) {
    expect(await indicator.evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('reading-progress');
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await indicator.evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('none');
  await page.goto('/pt/results');
  await expect(page.locator('.header-living')).toHaveAttribute('aria-current','page');
});

test.describe('the server document without scripts', () => {
  test.use({javaScriptEnabled:false});
  test('the expansion experiment and the primary home action remain available', async ({page}) => {
    await page.goto('/pt');
    await expect(page.locator('[data-results-cta]')).toHaveAccessibleName('Explorar resultados');
    await expect(page.locator('.expansion-story')).toHaveCount(0);
    await page.goto('/pt/resultado-vivo');
    await expect(page.locator('#expansao-em-etapas table')).toBeVisible();
  });
});

test('section motion follows the chapter and respects reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt/data');
  await expect(page.locator('main')).toHaveAttribute('data-motion-chapter', 'archive');
  const heading = page.getByRole('heading', {name:'Fontes de dados e software'});
  await heading.scrollIntoViewIfNeeded();
  const trace = () => heading.evaluate(node => getComputedStyle(node, '::after').animationName);
  await expect.poll(trace).toBe('atlas-chapter-trace');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect.poll(trace).toBe('none');
  await expect(heading).toBeVisible();
});
