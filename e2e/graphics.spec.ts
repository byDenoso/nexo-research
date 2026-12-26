import {expect, test} from '@playwright/test';
import {MAIN_OF} from '../src/lib/main-questions';
import {getBuildDate, getResults} from '../src/lib/data';
import {getFamilies} from '../src/lib/families';

const familyCount = String(getFamilies(getResults()).filter(f=>!MAIN_OF[f.slugs.en]).length);
const recordCount = String(getResults().length);

test('figures are complete and sit on the published values', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/pt');
  await page.goto('/pt/results/t-05ae703af393');
  const track = page.locator('.nx-plot-emphasis .nx-plot-track').first();
  const fraction = await track.evaluate(node => {
    const bar = node.querySelector('.nx-solid')!;
    return bar.getBoundingClientRect().width / node.clientWidth;
  });
  expect(fraction).toBeCloseTo(0.3896262521736844 / 10, 2);

  await page.goto('/pt/results/t-0e94e9e2951b');
  const erosita = page.locator('.record-figure .pair');
  await expect(erosita.locator('tbody td')).toHaveText(['2,18', '0,35']);
  await expect(erosita.locator('output')).toHaveText('2,18 σ');

  await page.goto('/pt/results');
  const facts = page.locator('.nx-catalogue-head dd');
  await expect(facts.nth(0)).toHaveText(familyCount);
  await expect(facts.nth(1)).toHaveText(recordCount);
});

test('reduced motion shows every figure complete at once', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/en');
  await expect(page.locator('[data-burst] button')).toHaveCount(6);
  await expect(page.locator('[data-burst] output')).toContainText('%');
  await expect(page.locator('[data-feature-study] figure')).toContainText('64.8%');
  await page.goto('/en/results/t-0e94e9e2951b');
  await expect(page.locator('.record-figure .pair output')).toHaveText('2.18 σ');
  await page.goto('/en/results/t-05ae703af393');
  await expect(page.locator('.nx-plot')).toBeVisible();
  expect(await page.locator('.nx-plot-track').first().evaluate(node => getComputedStyle(node).opacity)).toBe('1');
  await page.goto('/en/results');
  await expect(page.locator('.nx-catalogue-head dd').nth(1)).toHaveText(recordCount);
});

test.describe('without scripts', () => {
  test.use({javaScriptEnabled: false});
  test('figures and numbers are complete in the served page', async ({page}) => {
    await page.goto('/pt/results/t-05ae703af393');
    expect(await page.locator('.nx-plot-track').first().evaluate(node => getComputedStyle(node).opacity)).toBe('1');
    await page.goto('/pt/results');
    await expect(page.locator('.nx-catalogue-head dd').nth(0)).toHaveText(familyCount);
    await page.goto('/pt/results/t-0e94e9e2951b');
    await expect(page.locator('.record-figure .pair tbody td')).toHaveText(['2,18', '0,35']);
  });
});

test('the page never scrolls sideways', async ({page}) => {
  for (const width of [295, 320, 360, 768, 1440]) {
    await page.setViewportSize({width, height: 900});
    await page.goto('/pt');
    for (const top of [0, 600, 1800, 4200]) {
      await page.evaluate(value => window.scrollTo({top: value, behavior: 'instant'}), top);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px at ${top}`).toBeLessThanOrEqual(0);
    }
  }
});

test('the eROSITA plot switches with the keyboard and keeps the values and source available', async ({page, isMobile}) => {
  await page.goto('/pt/results/t-0e94e9e2951b');
  const story = page.locator('.record-figure .pair');
  const all = story.getByRole('radio', {name: 'Todos os intervalos'});
  const removed = story.getByRole('radio', {name: 'Sem o maior redshift'});
  const output = story.getByRole('status', {name: 'Significância nominal selecionada'});

  await all.focus();
  await expect(all).toBeFocused();
  await expect(all).toBeChecked();
  await expect(output).toHaveText('2,18 σ');
  expect(await all.evaluate(radio => getComputedStyle(radio.closest('label')!).outlineStyle)).toBe('solid');

  await page.keyboard.press('ArrowRight');
  await expect(removed).toBeFocused();
  await expect(removed).toBeChecked();
  await expect(output).toHaveText('0,35 σ');
  await page.keyboard.press('ArrowLeft');
  await expect(output).toHaveText('2,18 σ');

  if (isMobile) {
    await story.locator('label').filter({hasText: 'Sem o maior redshift'}).tap();
    await expect(output).toHaveText('0,35 σ');
  }
  await expect(story.getByRole('table')).toBeVisible();
  const source = page.locator('main a[href="/atlas-public.json"]').first();
  await expect(source).toHaveAttribute('href', '/atlas-public.json');
  expect((await page.request.get('/atlas-public.json')).ok()).toBeTruthy();
});

test('the DESI dossier exposes all seven omissions and signed changes with their source', async ({page}) => {
  await page.goto('/pt/results/families/exclusao-de-tracadores-bao');
  const comparisonLink = page.getByRole('link', {name: 'Comparar os ajustes após retirar cada traçador do DESI DR2'});
  await comparisonLink.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/intervalos-bao-desi-dr2-des-sn5yr-e-union3#desi-tracer-exclusion$/);
  const section = page.locator('#desi-tracer-exclusion');
  const table = section.getByRole('table');
  await expect(table.locator('tbody tr')).toHaveCount(8);
  await expect(table.getByRole('row', {name: /Todos os traçadores/})).toContainText('6,78');
  await expect(table.getByRole('row', {name: /LRG2/})).toContainText('−1,67');
  await expect(table.getByRole('row', {name: /LRG2/})).toContainText('−2,23');
  await expect(table.getByRole('row', {name: /Lyα/})).toContainText('+2,13');
  const source = section.getByRole('link', {name: 'Resultados (JSON)', exact: true});
  await expect(source).toHaveAttribute('href', '/desi-dr2-tracer-diagnostic.json');
  await source.focus();
  await expect(source).toBeFocused();
  const response = await page.request.get('/desi-dr2-tracer-diagnostic.json');
  expect(response.ok()).toBeTruthy();
  const json = await response.json();
  expect(json.record).toBe('desi-dr2-bao-bins-des-sn5yr-and-union3');
  expect(json.data_sources).toHaveLength(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the site update day does not replace scientific provenance dates', async ({page}) => {
  await page.goto('/pt/results');
  const catalogue = page.locator('.nx-catalogue-head');
  await expect(catalogue.getByText('Versão do site', {exact: true})).toBeVisible();
  await expect(catalogue.getByText('Última entrada no catálogo', {exact: true})).toHaveCount(0);
  await expect(catalogue.getByText('Última revisão editorial', {exact: true})).toHaveCount(0);
  const dates = await catalogue.locator('time').evaluateAll(nodes => nodes.map(node => node.getAttribute('datetime')));
  const snapshot = await (await page.request.get('/atlas-public.json')).json() as {tests: Array<{updated_at: string}>};
  expect(snapshot.tests.map(row => row.updated_at).sort().at(-1)).toBe('2026-10-09T12:37:10.351Z');
  expect(dates).toEqual([getBuildDate()]);
  await page.goto('/pt/results/sensibilidade-ao-redshift-des-sn5yr-e-union3');
  const sources = page.getByRole('complementary', {name: 'Fontes e código'});
  await expect(sources.getByText(/Última correção editorial/).locator('time')).toHaveAttribute('datetime', '2026-11-12');
  await expect(page.locator('#non-phantom-profile')).toHaveCount(0);
});
