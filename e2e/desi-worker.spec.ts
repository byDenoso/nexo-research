import {readFile, writeFile} from 'node:fs/promises';
import {expect, test, type Page} from '@playwright/test';
import {forceMainRenderer} from './desi-test-support';

test.use({launchOptions: {args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}});

const stageSelector = '.desi-stage';
const fullCounts = [143633, 941];

async function catalogueWorkers(page: Page) {
  const workers = page.workers();
  const names = await Promise.all(workers.map(worker => worker.evaluate(() => self.name).catch(() => null)));
  return workers.filter((_, index) => names[index] === 'desi-observatory');
}

async function counts(page: Page) {
  return page.locator('.desi-layers output').evaluateAll(nodes => nodes.map(node => Number((node as HTMLOutputElement).dataset.count)));
}

async function enable(page: Page, renderer: 'worker' | 'main') {
  const stage = page.locator(stageSelector);
  await expect(stage).toHaveAttribute('data-backend', 'webgl2', {timeout: 30_000});
  await expect(stage).toHaveAttribute('data-renderer', renderer);
  await expect(stage.locator('canvas')).toHaveCount(1);
  await expect.poll(() => counts(page)).toEqual(fullCounts);
}

async function open(page: Page, renderer: 'worker' | 'main') {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/pt/observatorio#estruturas');
  await expect(page.locator(stageSelector).getByRole('img')).toBeVisible();
  await page.locator('.desi-observatory').getByRole('button', {name: 'Ativar 3D'}).click();
  await enable(page, renderer);
}

async function exportImage(page: Page) {
  const [download] = await Promise.all([
    page.waitForEvent('download', {timeout: 12_000}),
    page.locator('.desi-observatory').getByRole('button', {name: 'Exportar PNG'}).click(),
  ]);
  expect(download.suggestedFilename()).toBe('NEXO-DESI-eROSITA-3D.png');
  const image = await readFile((await download.path())!);
  expect(image.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(image.byteLength).toBeGreaterThan(3000);
  return image;
}

async function imageDifference(page: Page, a: Buffer, b: Buffer) {
  return page.evaluate(async ([first, second]) => {
    const decode = async (encoded: string) => {
      const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], {type: 'image/png'}));
      const canvas = document.createElement('canvas');
      canvas.width = image.width; canvas.height = image.height;
      const c = canvas.getContext('2d')!;
      c.drawImage(image, 0, 0);
      image.close();
      return {width: canvas.width, height: canvas.height, data: c.getImageData(0, 0, canvas.width, canvas.height).data};
    };
    const x = await decode(first!); const y = await decode(second!);
    if (x.width !== y.width || x.height !== y.height) throw Error('PNG dimensions differ');
    let union = 0, visibleA = 0, visibleB = 0, significant = 0, signal = 0, absoluteError = 0;
    for (let i = 0; i < x.data.length; i += 4) {
      const alpha = x.data[i + 3]!, beta = y.data[i + 3]!;
      if (!alpha && !beta) continue;
      union++;
      if (alpha > 2) visibleA++;
      if (beta > 2) visibleB++;
      let max = Math.abs(alpha - beta);
      signal += Math.max(alpha, beta);
      absoluteError += max;
      // Compare premultiplied colours: unassociated 8-bit RGBA exported by
      // different canvas APIs can round invisible/very transparent values.
      for (let c = 0; c < 3; c++) {
        const l = x.data[i + c]! * alpha / 255, r = y.data[i + c]! * beta / 255;
        const d = Math.abs(l - r);
        signal += Math.max(l, r);
        absoluteError += d;
        max = Math.max(max, d);
      }
      if (max > 1.01) significant++;
    }
    return {width: x.width, height: x.height, visibleA, visibleB,
      relativeError: absoluteError / Math.max(signal, 1), significantFraction: significant / Math.max(union, 1)};
  }, [a.toString('base64'), b.toString('base64')]);
}

async function setTheme(page: Page, theme: 'dark' | 'light') {
  if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('button.theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme-changing', '');
}

test('worker renders the exact filtered catalogue, camera gestures, rotation, fullscreen and disposes on navigation', async ({page, context, isMobile}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({width: isMobile ? 390 : 1440, height: isMobile ? 844 : 1000});
  await open(page, 'worker');
  const stage = page.locator(stageSelector);
  const workers = await catalogueWorkers(page);
  expect(workers).toHaveLength(1);
  const worker = workers[0]!;

  const manifest = JSON.parse(await readFile(new URL('../public/observatory/provenance.json', import.meta.url), 'utf8')) as {parts: string[][]};
  const selected = await Promise.all(manifest.parts.map(async parts => {
    let n = 0;
    for (const name of parts) {
      const part = await readFile(new URL('../public/observatory/' + name, import.meta.url));
      for (let i = 12; i < part.length; i += 16) {
        const z = part.readFloatLE(i);
        if (z >= .2 - 1e-7 && z <= .25 + 1e-7) n++;
      }
    }
    return n;
  }));
  const min = page.getByRole('slider', {name: 'Redshift mínimo'});
  const max = page.getByRole('slider', {name: 'Redshift máximo'});
  for (let i = 0; i < 10; i++) await min.press('ArrowRight');
  for (let i = 0; i < 15; i++) await max.press('ArrowLeft');
  await expect(min).toHaveValue('0.2');
  await expect(max).toHaveValue('0.25');
  await expect.poll(() => counts(page)).toEqual(selected);
  await page.getByRole('checkbox', {name: 'DESI DR1'}).uncheck();
  await expect.poll(() => counts(page)).toEqual([0, selected[1]]);
  await page.getByRole('checkbox', {name: 'eROSITA eRASS1'}).uncheck();
  await expect.poll(() => counts(page)).toEqual([0, 0]);
  await page.getByRole('checkbox', {name: 'DESI DR1'}).check();
  await page.getByRole('checkbox', {name: 'eROSITA eRASS1'}).check();
  await expect.poll(() => counts(page)).toEqual(selected);
  await min.press('Home'); await max.press('End');
  await expect.poll(() => counts(page)).toEqual(fullCounts);

  const initial = await test.step('export initial worker image', () => exportImage(page));
  await stage.scrollIntoViewIfNeeded();
  const bounds = (await stage.boundingBox())!;
  const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height * .45;
  if (isMobile) {
    const cdp = await context.newCDPSession(page);
    try {
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x - 20, y}, {x: x + 20, y}]});
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x - 95, y}, {x: x + 95, y}]});
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    } finally { await cdp.detach(); }
  } else {
    await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x + 90, y + 38, {steps: 4}); await page.mouse.up();
    for (let i = 0; i < 5; i++) await page.locator('.desi-observatory').getByRole('button', {name: 'Ampliar', exact: true}).click();
  }
  await expect.poll(async () => (await counts(page))[0]).toBeLessThan(fullCounts[0]!);
  await page.locator('.desi-observatory').getByRole('button', {name: 'Restaurar câmera'}).click();
  await expect.poll(() => counts(page)).toEqual(fullCounts);
  await stage.press('ArrowRight');
  const rotated = await test.step('export after keyboard rotation', () => exportImage(page));
  expect((await imageDifference(page, initial, rotated)).relativeError).toBeGreaterThan(.002);
  await page.locator('.desi-observatory').getByRole('button', {name: 'Restaurar câmera'}).click();
  await expect.poll(() => counts(page)).toEqual(fullCounts);

  await page.locator('.desi-observatory').getByRole('button', {name: 'Tela cheia', exact: true}).click();
  await expect(page.locator('.desi-observatory').getByRole('button', {name: 'Sair da tela cheia'})).toBeVisible();
  await page.locator('.desi-observatory').getByRole('button', {name: 'Sair da tela cheia'}).click();
  await expect(page.locator('.desi-observatory').getByRole('button', {name: 'Tela cheia', exact: true})).toBeVisible();
  await page.locator('.desi-observatory').getByRole('button', {name: 'Retomar rotação'}).click();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute('data-running', 'true');
  await page.waitForTimeout(700);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute('data-running', 'false');
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute('data-running', 'true');
  await page.locator('.desi-observatory').getByRole('button', {name: 'Pausar rotação'}).click();
  await expect(stage).toHaveAttribute('data-running', 'false');
  // Compare the actual painted data, not just the UI's running flag.
  const animated = await test.step('export after animated rotation', () => exportImage(page));
  expect((await imageDifference(page, initial, animated)).relativeError).toBeGreaterThan(.002);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute('data-running', 'false');

  // The desktop header link is hidden on small screens; the footer link is a
  // real Next.js client navigation available in both viewport modes.
  await page.locator('footer a[href="/pt/research"]').click({timeout: 10_000});
  await expect(page).toHaveURL(/\/pt\/research/);
  await expect(stage).toHaveCount(0);
  await expect.poll(() => page.workers().includes(worker)).toBe(false);
});

test('worker and main export the same nonempty scientific PNG in both themes', async ({page, context, isMobile}, info) => {
  test.setTimeout(90_000);
  const fallback = await context.newPage();
  try {
    const viewport = {width: isMobile ? 390 : 1440, height: isMobile ? 844 : 1000};
    await page.setViewportSize(viewport);
    await fallback.setViewportSize(viewport);
    await forceMainRenderer(fallback);
    await open(page, 'worker'); await open(fallback, 'main');
    for (const theme of ['dark', 'light'] as const) {
      await setTheme(page, theme); await setTheme(fallback, theme);
      const main = await exportImage(fallback), worker = await exportImage(page);
      const result = await imageDifference(page, main, worker);
      expect(result.visibleA).toBeGreaterThan(100);
      expect(result.visibleB).toBeGreaterThan(100);
      expect(result.width * result.height).toBeLessThanOrEqual(902000);
      for (const candidate of [fallback, page]) {
        const stage = candidate.locator(stageSelector);
        await expect(stage).toHaveAttribute('data-buffer-width', String(result.width));
        await expect(stage).toHaveAttribute('data-buffer-height', String(result.height));
        const expected = await stage.evaluate(host => {
          const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
          const dpr = Math.min(window.devicePixelRatio || 1, w < 500 ? 1.25 : 1.65, Math.sqrt(900000 / (w * h)));
          return {width: Math.max(1, Math.round(w * dpr)), height: Math.max(1, Math.round(h * dpr))};
        });
        expect([result.width, result.height]).toEqual([expected.width, expected.height]);
      }
      // Same shader, draw order, geometry and resolution require pixel parity.
      // At most 0.1% of covered pixels may deviate by more than one premultiplied
      // 8-bit step, with <=0.1% total premultiplied signal error for PNG conversion.
      expect(result.significantFraction).toBeLessThanOrEqual(.001);
      expect(result.relativeError).toBeLessThanOrEqual(.001);
      console.log('DESI worker/main PNG parity', info.project.name, theme, JSON.stringify(result));
      for (const [renderer, image] of [['main', main], ['worker', worker]] as const) {
        const name = `desi-${renderer}-${theme}.png`;
        const path = info.outputPath(name);
        await writeFile(path, image);
        await info.attach(name, {path, contentType: 'image/png'});
      }
    }
  } finally { await fallback.close(); }
});

test('worker startup failure falls back to a fresh working main-thread canvas', async ({page, context}) => {
  test.setTimeout(60_000);
  await context.route('**/desi-worker-regression-unavailable.js', route => route.fulfill({status: 503, body: 'Unavailable'}));
  await page.addInitScript(() => {
    const Original = window.Worker;
    let attempts = 0;
    window.Worker = class extends Original {
      constructor(url: string | URL, options?: WorkerOptions) {
        if (options?.name === 'desi-observatory') attempts++;
        super(options?.name === 'desi-observatory' && attempts === 1 ? new URL('/desi-worker-regression-unavailable.js', location.href) : url, options);
        (window as Window & {desiStartupAttempts?: number}).desiStartupAttempts = attempts;
      }
    };
  });
  await open(page, 'main');
  expect(await page.evaluate(() => (window as Window & {desiStartupAttempts?: number}).desiStartupAttempts)).toBe(1);
  await expect(page.locator(stageSelector).locator('canvas')).toHaveCount(1);
  await expect.poll(async () => (await catalogueWorkers(page)).length).toBe(0);
  const png = await exportImage(page);
  const sample = await imageDifference(page, png, png);
  expect(sample.visibleA).toBeGreaterThan(100);
  expect(sample.relativeError).toBe(0);
});

test('worker restores full static resolution after adaptive rotation under controlled load', async ({page, isMobile}) => {
  test.skip(!isMobile, 'mobile backing store regression');
  test.setTimeout(60_000);
  await page.setViewportSize({width: 390, height: 844});
  await open(page, 'worker');
  const stage = page.locator(stageSelector);
  await stage.scrollIntoViewIfNeeded();
  const width = async () => Number(await stage.getAttribute('data-buffer-width'));
  await expect.poll(width).toBeGreaterThan(0);
  const full = await width();
  const worker = (await catalogueWorkers(page))[0]!;
  await worker.evaluate(() => {
    const original = WebGL2RenderingContext.prototype.drawArrays;
    (globalThis as typeof globalThis & {restoreDraw?: () => void}).restoreDraw = () => { WebGL2RenderingContext.prototype.drawArrays = original; };
    WebGL2RenderingContext.prototype.drawArrays = function(mode, first, count) {
      // Controlled delay to exercise the existing adaptive path; not an FPS benchmark.
      const until = performance.now() + 26;
      while (performance.now() < until) { /* deterministic workload */ }
      original.call(this, mode, first, count);
    };
  });
  await page.locator('.desi-observatory').getByRole('button', {name: 'Retomar rotação', exact: true}).click();
  await stage.scrollIntoViewIfNeeded();
  await expect.poll(width, {timeout: 15_000}).toBeLessThan(full);
  await worker.evaluate(() => (globalThis as typeof globalThis & {restoreDraw?: () => void}).restoreDraw?.());
  await page.locator('.desi-observatory').getByRole('button', {name: 'Pausar rotação', exact: true}).click();
  await stage.scrollIntoViewIfNeeded();
  await expect.poll(width).toBe(full);
  const image = await exportImage(page);
  expect(image.readUInt32BE(16)).toBe(full);
});
