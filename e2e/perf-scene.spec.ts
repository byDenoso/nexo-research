import {readFile} from 'node:fs/promises';
import {expect, test} from '@playwright/test';
import {forceMainRenderer} from './desi-test-support';

test.use({launchOptions: {args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}});

type Draw = {indexed: boolean; count: number};
type SceneWindow = Window & {sceneDraws?: Draw[]; cmbPixel?: number[]};

test('narrow redshift submits only the exact canonical subset to WebGL, full range remains intact', async ({page}) => {
  test.setTimeout(90_000);
  await forceMainRenderer(page);
  const manifest = JSON.parse(await readFile(new URL('../public/observatory/provenance.json', import.meta.url), 'utf8')) as {
    parts: string[][]; counts: {DESI: number; eROSITA: number};
  };
  const lo = .2 - 1e-7, hi = .25 + 1e-7;
  const expected = await Promise.all(manifest.parts.map(async parts => {
    let count = 0;
    for (const part of parts) {
      const values = await readFile(new URL('../public/observatory/' + part, import.meta.url));
      for (let offset = 12; offset < values.length; offset += 16) {
        const z = values.readFloatLE(offset);
        if (z >= Math.min(lo, Math.fround(lo)) && z <= Math.max(hi, Math.fround(hi))) count++;
      }
    }
    return count;
  }));
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.addInitScript(() => {
    const originalArrays = WebGL2RenderingContext.prototype.drawArrays;
    const originalElements = WebGL2RenderingContext.prototype.drawElements;
    function record(gl: WebGL2RenderingContext, mode: number, count: number, indexed: boolean) {
      if (mode !== gl.POINTS || !(gl.canvas instanceof HTMLCanvasElement) || !gl.canvas.parentElement?.matches('.desi-stage')) return;
      const samples = (window as SceneWindow).sceneDraws ??= [];
      samples.push({indexed, count});
      if (samples.length > 40) samples.shift();
    }
    WebGL2RenderingContext.prototype.drawArrays = function(mode, first, count) {
      originalArrays.call(this, mode, first, count);
      record(this, mode, count, false);
    };
    WebGL2RenderingContext.prototype.drawElements = function(mode, count, type, offset) {
      originalElements.call(this, mode, count, type, offset);
      record(this, mode, count, true);
    };
  });

  await page.goto('/pt/observatorio#estruturas');
  await page.getByRole('button', {name: 'Ativar 3D'}).click();
  await expect(page.locator('.desi-stage')).toHaveAttribute('data-backend', 'webgl2', {timeout: 30_000});
  await expect(page.locator('.desi-stage')).toHaveAttribute('data-renderer', 'main');
  const submitted = () => page.evaluate(() => (window as SceneWindow).sceneDraws?.slice(-2) ?? []);
  const full = [{indexed: false, count: manifest.counts.DESI}, {indexed: false, count: manifest.counts.eROSITA}];
  await expect.poll(submitted).toEqual(full);
  const min = page.getByRole('slider', {name: 'Redshift mínimo'});
  const max = page.getByRole('slider', {name: 'Redshift máximo'});
  for (let i = 0; i < 10; i++) await min.press('ArrowRight');
  for (let i = 0; i < 15; i++) await max.press('ArrowLeft');
  await expect(min).toHaveValue('0.2');
  await expect(max).toHaveValue('0.25');
  await expect.poll(submitted).toEqual(expected.map(count => ({indexed: true, count})));
  expect(expected[0]!).toBeLessThan(manifest.counts.DESI / 4);
  await min.press('Home');
  await max.press('End');
  await expect.poll(submitted).toEqual(full);
  await expect(page.locator('.desi-layers output')).toHaveText(['143.633', '941']);
  console.log('Exact narrow range GPU submissions:', JSON.stringify({full: [manifest.counts.DESI, manifest.counts.eROSITA], selected: expected}));
});

test('CMB sphere still renders with analytical edge antialiasing and no redundant framebuffer allocations', async ({page}) => {
  await forceMainRenderer(page);
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays = function(mode, first, count) {
      original.call(this, mode, first, count);
      if (!(this.canvas instanceof HTMLCanvasElement) || !this.canvas.parentElement?.matches('.cmb-stage') || (window as SceneWindow).cmbPixel) return;
      const rgba = new Uint8Array(4);
      this.readPixels(Math.floor(this.drawingBufferWidth / 2), Math.floor(this.drawingBufferHeight / 2), 1, 1, this.RGBA, this.UNSIGNED_BYTE, rgba);
      (window as SceneWindow).cmbPixel = Array.from(rgba);
    };
  });
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/pt/observatorio');
  const canvas = page.locator('.cmb-stage canvas');
  await canvas.scrollIntoViewIfNeeded();
  await expect(page.locator('#cmb').getByRole('button', {name: 'Retomar rotação', exact: true})).toBeEnabled({timeout: 15000});
  const attrs = await canvas.evaluate(node => (node as HTMLCanvasElement).getContext('webgl2')?.getContextAttributes());
  expect(attrs).toMatchObject({alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false});
  await expect.poll(() => page.evaluate(() => (window as SceneWindow).cmbPixel?.length ?? 0)).toBe(4);
  const center = await page.evaluate(() => (window as SceneWindow).cmbPixel);
  expect(center?.[3]).toBe(255);
  expect(center?.slice(0, 3).some(value => value > 0)).toBe(true);
  await canvas.press('ArrowRight');
  await expect(canvas).toHaveAttribute('data-running', 'false');
});
