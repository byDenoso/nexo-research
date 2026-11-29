import { expect, test, type Page } from '@playwright/test';

const routeTypes = [
  '', '/about', '/code', '/conhecimento', '/contact', '/data', '/methods', '/observatorio',
  '/projects', '/publications', '/research', '/resultado-vivo', '/results', '/updates',
  '/results/families/bao-tracer-exclusion', '/results/t-05ae703af393',
  '/results/t-0e94e9e2951b', '/results/page/2',
];

function widths(project: string) { return project === 'mobile' ? [295, 375] : [768, 1024, 1440]; }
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

for (const locale of ['pt', 'en']) {
  test(`${locale}: data and methods panel retains its own gutter in both themes`, async ({page}, info) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto(`/${locale}`);
    for (const width of widths(info.project.name)) {
      await resizeSettled(page, width);
      await page.locator('.catalogue-note').scrollIntoViewIfNeeded();
      for (const theme of ['light', 'dark']) {
        const actual = await page.locator('.catalogue-note').evaluate(async (panel, selectedTheme) => {
          document.documentElement.dataset.theme = selectedTheme;
          await document.fonts.ready;
          const frame = panel.getBoundingClientRect();
          const children = Array.from(panel.children).map(child => child.getBoundingClientRect());
          return {
            left: Math.min(...children.map(child => child.left - frame.left)),
            right: Math.min(...children.map(child => frame.right - child.right)),
            inlineOverflow: panel.scrollWidth - panel.clientWidth,
            factsOverflow: Math.max(...Array.from(panel.querySelectorAll<HTMLElement>('.inst-facts > div')).map(row => row.scrollWidth - row.clientWidth)),
          };
        }, theme);
        expect(actual.left, `${locale}/${theme}/${width}: left inset`).toBeGreaterThanOrEqual(15);
        expect(actual.right, `${locale}/${theme}/${width}: right inset`).toBeGreaterThanOrEqual(15);
        expect(actual.inlineOverflow, `${locale}/${theme}/${width}: panel overflow`).toBeLessThanOrEqual(1);
        expect(actual.factsOverflow, `${locale}/${theme}/${width}: fact row overflow`).toBeLessThanOrEqual(1);
      }
    }
  });

  test(`${locale}: public route layouts stay within the viewport`, async ({page}, info) => {
    test.setTimeout(120000);
    await page.emulateMedia({reducedMotion: 'reduce'});
    for (const route of routeTypes) {
      expect((await page.goto(`/${locale}${route}`, {waitUntil: 'domcontentloaded'}))?.status()).toBe(200);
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
