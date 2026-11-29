import {expect, test} from '@playwright/test';
import home from '../data/curated/home-figures.json' with {type:'json'};

test('home figures inspect real samples without moving the chart', async ({page, isMobile}) => {
  await page.goto('/pt');
  const inspector = page.locator('.home-card-fig .chart-inspector').first();
  const svg = inspector.locator('svg');
  const mark = inspector.locator('.mini-point [data-chart-detail]').nth(2);
  const hit = mark.locator('.chart-hit');
  const output = inspector.getByRole('status');
  const number = (v:number) => v.toLocaleString('pt-BR',{maximumFractionDigits:3});
  const source = home.hubble.bins[2]!;
  const label = `z = ${number(source.z)} · mᴮ = ${number(source.m)} ± ${number(source.err * 3)} mag (3σ) · N = ${source.n}`;
  await inspector.scrollIntoViewIfNeeded();
  const before = await svg.boundingBox();
  if (isMobile) await hit.tap();
  else await hit.hover();
  await expect(output).toHaveText(label);
  await expect(mark).toHaveAttribute('data-chart-active','');
  const after = await svg.boundingBox();
  // A compositor translation can introduce subpixel rounding (well below one
  // pixel), while the actual chart dimensions must stay unchanged.
  expect(after!.width).toBeCloseTo(before!.width, 2);
  expect(after!.height).toBeCloseTo(before!.height, 2);
});

test('spectral and offset values are available by keyboard with reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/en');
  const spectrum=page.locator('.home-card-fig .chart-inspector').nth(1);
  await spectrum.focus();
  await spectrum.press('Home');
  const nitrogen=home.spectrum.lines.find(l=>l.name==='N IV]')!;
  await expect(spectrum.getByRole('status')).toHaveText(`${nitrogen.name} · λ = ${nitrogen.um} µm`);
  await spectrum.press('End');
  const hydrogen=home.spectrum.lines.find(l=>l.name==='Hα')!;
  await expect(spectrum.getByRole('status')).toHaveText(`${hydrogen.name} · λ = ${hydrogen.um} µm`);
  await spectrum.press('Escape');
  await expect(spectrum.getByRole('status')).toBeHidden();
  const offset=page.locator('.des-offset-figure .chart-inspector');
  await offset.focus();
  await offset.press('Home');
  await expect(offset.getByRole('status')).toContainText('Pantheon+');
  await expect(offset.getByRole('status')).toContainText('mag (1σ)');
  expect(await offset.locator('.chart-reading').evaluate(node=>getComputedStyle(node).transitionDuration)).toBe('0s');
});
