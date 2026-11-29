import type {Page} from '@playwright/test';

/** Keep the legacy main-thread WebGL instrumentation honest: simulate browsers without a transferable canvas. */
export async function forceMainRenderer(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {value: undefined, configurable: true});
  });
}
