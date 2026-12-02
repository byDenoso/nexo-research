import {expect, test} from '@playwright/test';

const reveal = '[data-scroll-enter], [data-motion-arrive]';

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
  expect(await figure.evaluate(el => el.getAnimations({subtree: true}).length)).toBe(0);
  expect(await page.locator('body').evaluate(el => getComputedStyle(el, '::before').animationName)).toBe('none');
});

test('catalogue search updates real counts and reveals newly inserted rows without a mobile FLIP pass', async ({page, isMobile}) => {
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
  await expect(count.locator('span')).toHaveCSS('animation-name', 'nx-readout-arrive');
  await search.fill('');
  await expect(count).toHaveText(before);
  const row = page.locator('.nx-question-index > li').first();
  await row.scrollIntoViewIfNeeded();
  await expect(page.locator('.nx-question-index > li:is([data-scroll-enter], [data-motion-arrive])').first()).toBeVisible();
  if (isMobile) expect(await page.evaluate(() => (window as unknown as {__motionMetrics: {rowRects: number}}).__motionMetrics.rowRects)).toBe(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(count.locator('span')).toHaveCSS('animation-name', 'none');
  await expect(page.locator(reveal)).toHaveCount(0);
});
