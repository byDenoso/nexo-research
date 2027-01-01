import {expect, test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({reducedMotion:'reduce'});

test('a shared search exposes its constraints, accepts one removal and returns to the same question', async ({page}) => {
  await page.goto('/pt/results?sort=title&q=Planck&survey=Planck');
  const total = await page.locator('.nx-catalogue-head dd').first().innerText();
  const count = page.locator('#catalogue-count');
  const question = page.locator('.nx-question-index h3 a').last();
  const remove = page.getByRole('button', {name:'Remover Planck',exact:true});
  await expect(remove).toBeVisible();
  await expect(page.locator('#question-map')).toBeHidden();
  const audit = await new AxeBuilder({page}).include('.nx-catalogue-content').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(audit.violations.map(v=>v.id)).toEqual([]);
  await remove.click();
  await expect(page).toHaveURL(/\/pt\/results\?sort=title&q=Planck$/);
  const n = await page.locator('.nx-question-index > li').count();
  expect(n).toBeGreaterThan(1);
  await expect(count).toContainText(`${n} de ${total} perguntas exibidas`);
  const label = await question.innerText();
  await question.click();
  await expect(page.locator('h1')).toHaveText(label);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', label);
  await page.getByRole('link',{name:/Voltar à busca/}).click();
  await expect(page.getByRole('searchbox')).toHaveValue('Planck');
  await expect(question).toHaveText(label);
  await expect(question).toBeFocused();
  await expect(question).toBeInViewport();
});

test('the menu handles arrows and hands a scientific term to the catalogue', async ({page}) => {
  await page.goto('/en/research');
  await page.locator('.site-menu summary').click();
  const menu = page.locator('.site-menu');
  const search = menu.getByRole('searchbox');
  await search.press('ArrowDown');
  await expect(menu.getByRole('link', {name:'Explore results'})).toBeFocused();
  const shortcuts = ['Campaigns', 'Publications', 'Search and filters', 'Research areas', 'Observatories', 'Results archive'];
  for(const name of shortcuts) {
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('link', {name, exact:true})).toBeFocused();
  }
  for(let i=0;i<=shortcuts.length;i++) await page.keyboard.press('ArrowUp');
  await expect(search).toBeFocused();
  await search.fill('Planck');
  await expect(menu.getByRole('link',{name:'Search the catalogue'})).toBeVisible();
  await search.press('Enter');
  await expect(page).toHaveURL(/\/en\/results\?q=Planck$/);
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(page.getByRole('searchbox')).toHaveValue('Planck');
  const link = page.locator('.nx-question-index h3 a[href$="dynamical-dark-energy-and-high-l-planck"]');
  await link.click();
  await expect(page.locator('h1')).toContainText('high-ℓ Planck');
  await expect.poll(() => page.title()).toContain(await page.locator('h1').innerText());
});

test('a selected point holds while the mouse crosses the map', async ({page, isMobile}) => {
  test.skip(isMobile, 'Hover requires a mouse');
  await page.goto('/en/results');
  const points = page.locator('#question-map button[aria-pressed]');
  await points.last().click();
  await points.first().hover();
  await expect(points.last()).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Unpin question'}).click();
  await points.first().hover();
  await expect(points.first()).toHaveAttribute('aria-pressed','true');
});

test('filters work on a narrow phone and invalid legacy options do not hide results', async ({page}) => {
  await page.setViewportSize({width:320,height:680});
  await page.goto('/pt/results?survey=missing&year=9999&page=-2');
  await expect(page).toHaveURL(/\/pt\/results$/);
  await page.locator('.journal-toggle').click();
  await page.getByLabel('Levantamento mencionado').selectOption('Planck');
  await page.locator('.journal-apply').click();
  await expect(page.locator('.journal-toggle')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#catalogue-count')).toBeFocused();
  await expect(page.locator('.nx-question-index h3 a').first()).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('searchbox').fill('xyz987novalues');
  await page.getByRole('button',{name:'Limpar filtros'}).click();
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(page.getByRole('searchbox')).toBeFocused();
});

test('the tablet index keeps thumbnails legible and sticky filters in view after scrolling', async ({page}) => {
  await page.setViewportSize({width:768,height:860});
  await page.goto('/pt/results');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion', '');
  const widths = await page.locator('.journal-mini').evaluateAll(nodes=>nodes.map(el=>el.clientWidth));
  expect(widths.length).toBeGreaterThan(0);
  expect(Math.min(...widths)).toBeGreaterThanOrEqual(144);
  await page.evaluate(()=>window.scrollTo(0, 2000));
  await page.locator('.journal-toggle').click();
  await expect(page.locator('.journal-apply')).toBeInViewport();
  await expect(page.getByLabel('Levantamento mencionado')).toBeInViewport();
  await page.locator('.journal-toggle').click();
  await page.evaluate(()=>window.scrollTo(0, 2000));
  await page.locator('.nx-search input').fill('DESI');
  await expect(page.locator('.nx-question-index h3 a').first()).toBeInViewport();
});
