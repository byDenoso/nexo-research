import {expect, test} from '@playwright/test';

for (const [locale, status] of [['pt', 'Esta seção está em preparação.'], ['en', 'This section is in preparation.']] as const) {
  test(`serves the preparation notice and withdraws the bibliography in ${locale}`, async ({request, page}) => {
    await page.goto(`/${locale}/resultados-abertos`);
    await expect(page.locator('main article p')).toHaveText(status);
    await expect(page.locator('main article [download], main article input, main article time')).toHaveCount(0);
    await expect(page.locator(`a[href^="/${locale}/publications"]`)).toHaveCount(0);
    expect((await request.get(`/${locale}/publications`)).status()).toBe(404);
  });
}
test('old public files are unavailable', async ({request}) => {
  for (const path of ['/downloads/calibration-models.json', '/downloads/matter-fraction.json', '/observatory/hubble-live.json']) {
    expect((await request.get(path)).status()).toBe(404);
  }
});
