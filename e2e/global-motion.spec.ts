import {expect, test} from '@playwright/test';

test('the homepage CMB comparison stays still with motion enabled', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt');
  const table = page.getByRole('table', {name: 'Comparação por configuração do CMB'});
  await table.scrollIntoViewIfNeeded();
  await expect(table).toHaveCSS('animation-name', 'none');
  await expect(table).toHaveCSS('transform', 'none');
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
