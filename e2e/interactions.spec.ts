import {expect, test} from '@playwright/test';

test.use({reducedMotion: 'no-preference'});

test('hover and keyboard feedback leave the photographic frame and the page fixed', async ({page,isMobile}) => {
  await page.goto('/pt');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
  const tile = page.locator('main [data-image]').first();
  await tile.scrollIntoViewIfNeeded();
  const image = tile.locator('img');
  await expect(image).toHaveCSS('scale','none');
  const size = () => tile.evaluate(el => [el.clientWidth,el.clientHeight,document.documentElement.scrollWidth]);
  const before = await size();
  if (isMobile) {
    await page.keyboard.press('Tab');
    await tile.focus();
  } else {
    await tile.hover();
  }
  await expect(image).toHaveCSS('scale','1.045');
  expect(await size()).toEqual(before);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(image).toHaveCSS('scale','none');
  await expect(tile.locator('.nx-arrow')).toHaveCSS('transform','none');
});

test('selecting a question animates the label and ring, keeping the data circle at its exact size', async ({page,isMobile}) => {
  await page.goto('/en/results');
  const toggle = page.locator('[aria-controls="question-map"]');
  if (isMobile) {
    await page.locator('.journal-toggle').tap();
    await expect(page.locator('.nx-filters label').nth(1)).toHaveCSS('animation-name','nx-switch-in');
    await page.locator('.journal-toggle').tap();
    await toggle.tap();
  }
  const dot = page.locator('#question-map button').last();
  const diameter = () => dot.locator('i').evaluate(el => el.getBoundingClientRect().width);
  const width = await diameter();
  expect(width).toBeGreaterThan(0);
  if (isMobile) await dot.tap();
  else await dot.hover();
  await expect(dot).toHaveAttribute('aria-pressed','true');
  expect(await diameter()).toBe(width);
  await expect(page.locator('#question-map [aria-live] a span')).toHaveCSS('animation-name',/label-in/);

  const entry = page.locator('.nx-question-index article').first();
  const link = entry.locator('h3 a');
  await link.focus();
  await expect.poll(() => entry.evaluate(el => getComputedStyle(el,'::before').transform)).toBe('matrix(1, 0, 0, 1, 0, 0)');
  await expect(entry).toHaveCSS('translate','none');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#question-map [aria-live] a span')).toHaveCSS('animation-name','none');
});

test('technical and intuitive reading switch with the system motion preference', async ({page}) => {
  await page.goto('/pt/results/t-05ae703af393');
  const mode = page.getByRole('button',{name:'Leitura técnica'});
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
  await mode.click();
  await expect(mode).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.reading-text')).toHaveCSS('animation-name','nx-switch-in');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:'Visão geral'}).click();
  await expect(page.locator('.reading-text')).toHaveCSS('animation-name','none');
});
