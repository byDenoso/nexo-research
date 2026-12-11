import { expect, test, type Page } from '@playwright/test';

import {href} from '../src/lib/seo';

const routeTypes = [
  '', '/about', '/code', '/conhecimento', '/contact', '/data', '/methods', '/observatorio',
  '/projects', '/publications', '/campaigns', '/research', '/resultado-vivo', '/results', '/updates',
  '/results/families/bao-tracer-exclusion', '/results/t-05ae703af393',
  '/results/t-0e94e9e2951b', '/results/page/2',
];

function widths(project: string) { return project === 'mobile' ? [295, 320, 375, 390] : [768, 1024, 1440, 1920]; }
async function resizeSettled(page: Page, width: number) {
  await page.setViewportSize({width, height: 900});
  await page.evaluate(async () => {
    const start = performance.now();
    do {
      await new Promise(requestAnimationFrame);
      document.documentElement.getBoundingClientRect();
    } while (performance.now() - start < 100);
  });
}

for (const locale of ['pt', 'en'] as const) {
  test(`${locale}: public route layouts stay within the viewport`, async ({page}, info) => {
    test.setTimeout(120000);
    await page.emulateMedia({reducedMotion: 'reduce'});
    for (const route of routeTypes) {
      expect((await page.goto(href(locale, route), {waitUntil: 'domcontentloaded'}))?.status()).toBe(200);
      await page.locator('main').evaluate(async main => {
        await document.fonts.ready;
        for (const child of main.querySelectorAll<HTMLElement>('*')) {
          if (getComputedStyle(child).contentVisibility === 'auto') child.style.contentVisibility = 'visible';
        }
      });
      for (const width of widths(info.project.name)) {
        await resizeSettled(page, width);
        for (const theme of ['light', 'dark']) {
          const measurements = await page.evaluate(selectedTheme => {
            document.documentElement.dataset.theme = selectedTheme;
            const header = document.querySelector<HTMLElement>('.header-inner')!;
            const logo = header.querySelector<HTMLElement>('.wordmark')!;
            const controls = header.querySelector<HTMLElement>('.header-controls')!;
            const nav = header.querySelector<HTMLElement>('.primary-nav')!;
            const headerBounds = header.getBoundingClientRect();
            const logoBounds = logo.getBoundingClientRect();
            const controlBounds = controls.getBoundingClientRect();
            const navBounds = nav.getBoundingClientRect();
            return {
              viewportOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              headerOverflow: Math.max(0, controlBounds.right - headerBounds.right, headerBounds.left - logoBounds.left),
              controlsOverlap: Math.max(0, logoBounds.right - controlBounds.left),
              navOverlap: navBounds.width > 0 ? Math.max(0, logoBounds.right - navBounds.left, navBounds.right - controlBounds.left) : 0,
            };
          }, theme);
          for (const [name, value] of Object.entries(measurements)) {
            expect(value, `${locale}${route}/${theme}/${width}: ${name}`).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });
}

test('narrow header keeps its controls accessible with wider font metrics', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.setViewportSize({width: 295, height: 900});
  for (const locale of ['pt', 'en']) {
    await page.goto(`/${locale}`);
    await page.evaluate(() => document.fonts.ready);
    // Browser/OS fallback font metrics vary. Stress the real lockup without
    // replacing links, controls or their actual minimum target dimensions.
    await page.addStyleTag({content: '.site-header .brand-lockup, .site-header .brand-signature, .site-header .brand-descriptor { font-family: Verdana, sans-serif !important; letter-spacing: .035em; }'});
    const bounds = await page.locator('.site-header').evaluate(header => {
      const frame = header.getBoundingClientRect();
      const logo = header.querySelector('.wordmark')!.getBoundingClientRect();
      const buttons = Array.from(header.querySelectorAll<HTMLElement>('.header-controls .header-control')).map(control => control.getBoundingClientRect());
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        overlap: logo.right - Math.min(...buttons.map(button => button.left)),
        right: Math.max(...buttons.map(button => button.right)) - frame.right,
        minWidth: Math.min(...buttons.map(button => button.width)),
        minHeight: Math.min(...buttons.map(button => button.height)),
      };
    });
    expect(bounds.overflow).toBeLessThanOrEqual(1);
    expect(bounds.overlap).toBeLessThanOrEqual(1);
    expect(bounds.right).toBeLessThanOrEqual(1);
    expect(bounds.minWidth).toBeGreaterThanOrEqual(34);
    expect(bounds.minHeight).toBeGreaterThanOrEqual(44);
  }
});
