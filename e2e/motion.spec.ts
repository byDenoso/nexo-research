import {expect, test} from '@playwright/test';

test('cover layers scrub reversibly and reduced motion leaves the full page readable', async ({page, isMobile}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt');
  const cover = page.locator('[data-atlas-cover]');
  const picture = cover.locator('picture');
  const title = cover.getByRole('heading', {level: 1});
  await expect(title).toBeVisible();
  await expect(title).toHaveCSS('animation-name', isMobile ? 'none' : /atlas-title-settle$/);
  await expect(picture).toHaveCSS('animation-name', /atlas-horizon-drift$/);
  const pictureTransform = () => picture.evaluate(element => getComputedStyle(element).transform);
  const initial = await pictureTransform();
  await page.evaluate(() => window.scrollTo({top: 360, behavior: 'instant'}));
  await expect.poll(pictureTransform).not.toEqual(initial);
  await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
  await expect.poll(pictureTransform).toEqual(initial);
  const menu = page.locator('.site-menu');
  await menu.locator('summary').click();
  await expect(menu.locator('.site-menu-panel')).toBeVisible();
  await expect(menu.locator('.site-menu-panel')).toHaveCSS('animation-name', 'atlas-menu-open');
  await page.keyboard.press('Escape');
  await expect(menu.locator('summary')).toBeFocused();
  await expect(menu).not.toHaveAttribute('open', '');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(picture).toHaveCSS('animation-name', 'none');
  await expect(title).toHaveCSS('animation-name', 'none');
  await expect(title).toBeVisible();
});

test('cosmic time follows the in-between scroll position and yields to direct controls', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt/resultado-vivo');
  const story = page.locator('.expansion-story');
  const slider = story.getByRole('slider', {name:'Tempo cósmico'});
  const readout = story.locator('.lab-table tbody');
  const follow = story.getByRole('button', {name:'Seguir rolagem'});
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  const midpoint = Number(await slider.getAttribute('min')) + 1;
  const scrollInStory = (fraction: number) => story.locator('[data-epoch]').evaluateAll((steps, ratio) => {
    const center = (step: Element) => {const rect = step.getBoundingClientRect(); return rect.top + rect.height / 2;};
    window.scrollBy({top: center(steps[0]!) + (center(steps[1]!) - center(steps[0]!)) * ratio - innerHeight * .55, behavior: 'instant'});
  }, fraction);
  const readAge = async () => Number(await slider.inputValue());
  await scrollInStory(.43);
  await expect.poll(readAge).toBeGreaterThan(midpoint);
  const forward = await readAge();
  await scrollInStory(.18);
  await expect.poll(readAge).toBeLessThan(forward);
  await story.getByRole('button', {name:'Observação', exact:true}).click();
  await expect(follow).toHaveAttribute('aria-pressed','false');
  await expect(readout).toContainText('1.500 nm');
  await scrollInStory(.21);
  await expect(readout).toContainText('1.500 nm');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(follow).toHaveCount(0);
  await expect(story.locator('.story-scrub-readout')).toBeHidden();
  await expect(readout).toBeAttached();
});

test('hover gives the results link feedback without moving it', async ({page, isMobile}) => {
  test.skip(isMobile, 'Touch uses press and focus feedback.');
  await page.goto('/en');
  const link = page.locator('[data-results-cta]');
  const bounds = await link.boundingBox();
  await link.hover();
  await expect(link).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await link.boundingBox()).toEqual(bounds);
  await page.mouse.move(0, 0);
  await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('navigation preserves route, controls and readable data with either theme', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt');
  await page.getByRole('button', {name: 'Alternar tema'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('link', {name: 'Resultado vivo', exact: false}).first().click();
  await expect(page).toHaveURL(/\/pt\/resultado-vivo/);
  await expect(page.getByRole('heading', {level: 1})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('main')).toHaveAttribute('data-motion-chapter', 'experiment');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('CMB rotation stops offscreen, on pause, and for reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt/observatorio');
  const canvas = page.locator('.cmb-stage canvas');
  const cmb = page.locator('.cmb-section');
  const pause = cmb.getByRole('button', {name: 'Pausar rotação', exact: true});
  const resume = cmb.getByRole('button', {name: 'Retomar rotação', exact: true});
  await canvas.scrollIntoViewIfNeeded();
  await expect(pause).toBeEnabled({timeout: 15000});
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
  test('the cover title, evidence and links are present before hydration', async ({page}) => {
    await page.goto('/pt');
    await expect(page.getByRole('heading', {level: 1})).toBeVisible();
    await expect(page.locator('[data-simulation-plate]')).toBeVisible();
    await expect(page.locator('[data-results-cta]')).toHaveAttribute('href', '/pt/results');
    await expect(page.locator('html')).not.toHaveAttribute('data-lab-motion', '');
  });
});
