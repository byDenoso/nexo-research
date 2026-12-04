import {expect, test} from '@playwright/test';

test.use({javaScriptEnabled: false});

for (const locale of ['pt', 'en'] as const) {
  test(`the homepage links the CMB comparison and the catalogue object without JavaScript (${locale})`, async ({page}) => {
    const pt = locale === 'pt';
    await page.goto('/' + locale);
    const feature = page.locator('[data-calibration-feature]');
    const key = feature.locator('[data-calibration-key]');
    await expect(key).toBeVisible();
    await expect(key).toContainText(pt ? /14,1.*1,0/ : /14\.1.*1\.0/);
    const table = page.getByRole('table', {name: pt ? 'Comparação por configuração do CMB' : 'Comparison by CMB configuration'});
    const calibration = page.getByRole('table', {name: /CPL.*ΛCDM/});
    await expect(table).toBeHidden();
    await page.locator('summary').getByText(pt ? 'Método, calibrações e comparação com o CMB' : 'Methods, calibrations and CMB comparison', {exact: true}).press('Enter');
    await expect(calibration.getByRole('row', {name: /DES-Dovekie/}).getByRole('cell')).toHaveText(pt ? ['14,1', '1,0'] : ['14.1', '1.0']);
    await expect(calibration.getByRole('row', {name: /Pantheon\+/}).getByRole('cell')).toHaveText(pt ? ['10,8', '4,0'] : ['10.8', '4.0']);
    await expect(page.locator('[data-calibration-feature] time')).toHaveAttribute('datetime', '2026-12-03');
    const cmb = page.locator('[data-cmb-plate]');
    await expect(cmb.locator('figcaption')).toHaveText(pt ? 'BAO DESI DR2 + Pantheon+ (DES travado)' : 'DESI DR2 BAO + Pantheon+ (DES zero point tied)');
    await expect(cmb).toContainText(pt ? 'comparação separada' : 'separate comparison');
    await expect(cmb).toContainText(pt ? 'significância global entre as configurações testadas' : 'global significance across the configurations tested');
    await expect(page.locator('[data-calibration-feature]')).toContainText('Physics of the Dark Universe');
    await expect(page.getByRole('link', {name: pt ? 'Ver o registro do manuscrito' : 'View the manuscript record'})).toHaveAttribute('href', `/${locale}/publications#dde-supernova-recombination`);

    await expect(table.getByRole('row', {name: /Planck PR4/})).toContainText(pt ? '3,15' : '3.15');
    await expect(table.getByRole('row', {name: /P-ACT/})).toContainText(pt ? '3,09' : '3.09');
    await expect(table.getByRole('row', {name: /SPT-3G D1/})).toContainText(pt ? '3,08' : '3.08');
    await expect(table.getByRole('row', {name: /ACT DR6.*SPT-3G/})).toContainText(pt ? '3,13' : '3.13');

    const record = page.getByRole('link', {name: pt ? 'Ler o registro do CMB' : 'Read the CMB result'});
    await expect(record).toHaveAttribute('href', pt ? '/pt/results/w0-wa-com-cmb-medido-do-solo' : '/en/results/w0-wa-with-ground-based-cmb');
    await record.focus();
    await expect(record).toBeFocused();

    await page.getByRole('link', {name: pt ? 'Explorar a evidência de GN1242645' : 'Explore the GN1242645 evidence'}).click();
    await expect(page).toHaveURL(new RegExp('/' + locale + '/objects/gn1242645$'));
    await expect(page.getByRole('heading', {level: 1})).toContainText(pt ? 'Uma luz de 13,5 bilhões de anos' : 'Light from 13.5 billion years ago');
    await expect(page.locator('main')).toContainText(pt ? '27,4 ± 4,7 nJy' : '27.4 ± 4.7 nJy');
    await expect(page.locator('main')).toContainText(pt ? 'ficou inconclusivo' : 'was inconclusive');
  });
}
