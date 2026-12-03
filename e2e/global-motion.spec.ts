import {expect, test} from '@playwright/test';

test('the cover figure stays still while its data selection changes', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt');
  const plate = page.locator('[data-simulation-plate]');
  const figure = plate.locator('svg');
  const size = () => figure.evaluate(el => ({width: el.clientWidth, height: el.clientHeight}));
  const before = await size();
  await plate.getByRole('radio', {name: /Sinal menor/}).check();
  await expect(plate.locator('[data-sector="comparable"]')).toHaveCSS('opacity', '0.28');
  expect(await size()).toEqual(before);
  const needle = figure.locator('[data-simulation-needle]');
  await expect(needle).toHaveCSS('opacity', '1');
  await expect(needle).not.toHaveCSS('rotate', 'none');
  await expect(plate.locator('[data-sector="comparable"]')).toHaveCSS('transform', 'none');
  expect(await page.locator('body').evaluate(el => getComputedStyle(el, '::before').animationName)).toBe('none');
});

test('catalogue search updates real counts and keeps rows still without a mobile FLIP pass', async ({page, isMobile}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.addInitScript(() => {
    const metrics = {rowRects: 0};
    Object.defineProperty(window, '__motionMetrics', {value:metrics});
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function() {
      if (this instanceof HTMLElement && this.hasAttribute('data-family')) metrics.rowRects++;
      return original.call(this);
    };
  });
  await page.goto('/pt/results');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion', '');
  const search = page.locator('.nx-filters input[type=search]');
  const count = page.locator('.results-count');
  const before = await count.innerText();
  await page.evaluate(() => {(window as unknown as {__motionMetrics: {rowRects: number}}).__motionMetrics.rowRects = 0;});
  await search.fill('sem-resultado-987654321');
  await expect(page.locator('.empty-state')).toBeVisible();
  await expect(count).not.toHaveText(before);
  await expect(count.locator('span')).toHaveCSS('animation-name', 'atlas-count-update');
  await search.fill('');
  await expect(count).toHaveText(before);
  const row = page.locator('.nx-question-index > li').first();
  await row.scrollIntoViewIfNeeded();
  await expect(row).toBeVisible();
  await expect(row).toHaveCSS('animation-name', 'none');
  if (isMobile) expect(await page.evaluate(() => (window as unknown as {__motionMetrics: {rowRects: number}}).__motionMetrics.rowRects)).toBe(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(count.locator('span')).toHaveCSS('animation-name', 'none');
  await expect(row).toHaveCSS('animation-name', 'none');
});
