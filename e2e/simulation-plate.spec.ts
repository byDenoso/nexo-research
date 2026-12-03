import {expect, test} from '@playwright/test';

test.use({javaScriptEnabled: false});

for (const locale of ['pt', 'en'] as const) {
  test(`the homepage links the CMB comparison and the catalogue object without JavaScript (${locale})`, async ({page}) => {
    const pt = locale === 'pt';
    await page.goto('/' + locale);
    const table = page.getByRole('table', {name: pt ? 'Comparação por configuração do CMB' : 'Comparison by CMB configuration'});

    await expect(table.getByRole('row', {name: /Planck PR4/})).toContainText(pt ? '3,15' : '3.15');
    await expect(table.getByRole('row', {name: /P-ACT/})).toContainText(pt ? '3,09' : '3.09');
    await expect(table.getByRole('row', {name: /SPT-3G D1/})).toContainText(pt ? '3,08' : '3.08');
    await expect(table.getByRole('row', {name: /ACT DR6.*SPT-3G/})).toContainText(pt ? '3,13' : '3.13');

    const record = page.getByRole('link', {name: pt ? 'Ler o registro do CMB' : 'Read the CMB result'});
    await expect(record).toHaveAttribute('href', pt ? '/pt/results/w0-wa-com-cmb-medido-do-solo' : '/en/results/w0-wa-with-ground-based-cmb');
    await record.focus();
    await expect(record).toBeFocused();

    await page.getByRole('link', {name: pt ? 'Consultar ficha de GN1242645' : 'View the GN1242645 record'}).click();
    await expect(page).toHaveURL(new RegExp('/' + locale + '/objects/gn1242645$'));
    await expect(page.getByRole('heading', {name: 'GN1242645', exact: true})).toBeVisible();
  });
}
