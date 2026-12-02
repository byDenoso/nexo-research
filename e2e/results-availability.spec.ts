import {expect, test} from '@playwright/test';

for (const locale of ['pt', 'en'] as const) {
  test(`redirects withdrawn results to the ${locale} catalogue`, async ({request, page}) => {
    const response = await request.get(`/${locale}/resultados-abertos`, {maxRedirects: 0});
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe(`/${locale}/results`);
    await page.goto(`/${locale}/results`);
    await expect(page.locator('a[href*="/resultados-abertos"]')).toHaveCount(0);
  });
}

test('previous English paths permanently redirect to the matching canonical page', async ({request}) => {
  for (const [oldPath, newPath] of [['autor', 'author'], ['resultado-vivo', 'live-result'], ['conhecimento', 'knowledge']]) {
    const response = await request.get(`/en/${oldPath}?ref=bookmark`, {maxRedirects: 0});
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(`/en/${newPath}?ref=bookmark`);
  }
});
test('old public files are unavailable', async ({request}) => {
  for (const path of ['/downloads/calibration-models.json', '/downloads/matter-fraction.json', '/observatory/hubble-live.json']) {
    expect((await request.get(path)).status()).toBe(404);
  }
});
