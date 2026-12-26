import {expect, test} from '@playwright/test';

test('cinematic title, section and menu entrances are bounded and accessible', async ({page, isMobile}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt');
  const title = page.getByRole('heading', {level: 1});
  await expect(title).toHaveAttribute('data-route-enter', '');
  await expect(title).toHaveCSS('animation-name', 'nx-title-arrive');
  await expect(title).toHaveCSS('animation-duration', isMobile ? '0.42s' : '0.7s');
  await expect(title).toBeVisible();
  const menu = page.locator('.site-menu');
  await menu.locator('summary').click();
  await expect(menu.locator('.site-menu-panel')).toBeVisible();
  await expect(menu.locator('.site-menu-panel')).toHaveCSS('animation-name', 'nx-menu-arrive');
  await page.keyboard.press('Escape');
  await expect(menu.locator('summary')).toBeFocused();
  await expect(menu).not.toHaveAttribute('open', '');
  await page.goto('/pt/data');
  await expect(page.getByRole('heading', {level: 1})).toHaveCSS('animation-name', 'nx-title-arrive');
  const section = page.getByRole('region', {name: 'Fontes de dados e software', exact: true});
  await section.scrollIntoViewIfNeeded();
  await expect(section).toHaveAttribute('data-scroll-enter', /^[0-2]$/);
  await expect(section).toHaveCSS('animation-name', 'nx-section-entry');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(section).not.toHaveAttribute('data-scroll-enter', /./);
  await expect(section).toHaveCSS('animation-name', 'none');
  await expect(page.getByRole('heading', {level: 1})).toHaveCSS('animation-name', 'none');
});

test('hover responds to a fine pointer without changing document geometry', async ({page, isMobile}) => {
  test.skip(isMobile, 'Touch uses press and focus feedback, not hover.');
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/en');
  const card = page.locator('main a[data-image]').first();
  await card.scrollIntoViewIfNeeded();
  const initial = await card.evaluate(el => ({w: el.clientWidth, h: el.clientHeight}));
  await card.hover();
  await expect(card.locator('svg.nx-arrow')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 3, 0)');
  expect(await card.evaluate(el => ({w: el.clientWidth, h: el.clientHeight}))).toEqual(initial);
  await page.mouse.move(0, 0);
  await expect(card.locator('svg.nx-arrow')).toHaveCSS('transform','none');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await card.hover();
  await expect(card.locator('svg.nx-arrow')).toHaveCSS('transform','none');
});

test('navigation preserves route, controls and readable data with either theme', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt');
  await page.getByRole('button', {name: 'Alternar tema'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('.site-menu summary').click();
  await page.locator('.site-menu').getByRole('link', {name: 'Resultado Vivo', exact: true}).click();
  await expect(page).toHaveURL(/\/pt\/resultado-vivo/);
  await expect(page.locator('[data-reading-slot] h1')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('main h1')).toHaveAttribute('data-route-enter', '');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('CMB rotation stops offscreen, on pause, and for reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt/observatorio');
  const canvas = page.locator('.cmb-stage canvas');
  const pause = page.locator('.cmb-sphere').getByRole('button', {name: 'Pausar rotação', exact: true});
  const resume = page.locator('.cmb-sphere').getByRole('button', {name: 'Retomar rotação', exact: true});
  await canvas.scrollIntoViewIfNeeded();
  await expect(resume).toBeEnabled({timeout: 15000});
  await expect(canvas).toHaveAttribute('data-running','false');
  await resume.click();
  await canvas.scrollIntoViewIfNeeded();
  await expect(pause).toBeEnabled();
  await expect(canvas).toHaveAttribute('data-running', 'true');
  await pause.click();
  await expect(canvas).toHaveAttribute('data-running', 'false');
  await resume.click();
  await expect(canvas).toHaveAttribute('data-running', 'true');
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute('data-running', 'false');
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute('data-running', 'true');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(canvas).toHaveAttribute('data-running', 'false');
});

test.describe('no JavaScript', () => {
  test.use({javaScriptEnabled: false});
  test('titles, cards, graphs and links are present without waiting for motion', async ({page}) => {
    await page.goto('/pt');
    await expect(page.getByRole('heading', {level: 1})).toBeVisible();
    await expect(page.locator('[data-burst] output')).toContainText('+23,30%');
    await expect(page.locator('main a[data-image]').first()).toBeVisible();
    await expect(page.locator('section#featured-result figure svg')).toHaveCSS('opacity', '1');
    await expect(page.locator('html')).not.toHaveAttribute('data-lab-motion', '');
  });
});
