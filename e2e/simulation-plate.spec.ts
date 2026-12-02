import {expect, test} from '@playwright/test';

test.use({javaScriptEnabled: false});

for (const locale of ['pt', 'en'] as const) {
  test(`the simulation plate can be read and focused without JavaScript (${locale})`, async ({page}) => {
    await page.goto('/' + locale);
    const plate = page.locator('figure[data-simulation-plate]');
    const readout = plate.getByRole('radio');
    const comparable = plate.locator('[data-sector="comparable"]');
    const smaller = plate.locator('[data-sector="smaller"]');

    await expect(plate).toContainText(locale === 'pt' ? '6.480' : '6,480');
    await expect(plate).toContainText(locale === 'pt' ? '3.520' : '3,520');
    await expect(readout.nth(0)).toBeChecked();
    await expect(comparable).toHaveCSS('opacity', '1');
    await expect(smaller).toHaveCSS('opacity', '1');
    await readout.nth(0).focus();
    await page.keyboard.press('ArrowDown');
    await expect(readout.nth(1)).toBeChecked();
    await expect(smaller).toHaveCSS('opacity', '0.28');
    await page.keyboard.press('ArrowDown');
    await expect(readout.nth(2)).toBeChecked();
    await expect(comparable).toHaveCSS('opacity', '0.28');
    await expect(smaller).toHaveCSS('opacity', '1');
  });
}
