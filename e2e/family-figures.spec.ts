import {expect, test} from '@playwright/test';

for (const [family, count] of [['exclusao-de-faixas-de-redshift', 34], ['concentracao-do-sinal-por-redshift', 16]] as const) {
  test(`the ${family} figure preserves all ${count} comparable published runs`, async ({page}) => {
    await page.goto(`/pt/results/families/${family}`);
    const figure = page.locator('.family-layout figure');
    await expect(figure).toHaveCount(1);
    await expect(figure.locator('.sens-dot')).toHaveCount(count);
    await figure.getByText('Ver os dados em tabela').click();
    await expect(figure.locator('tbody tr')).toHaveCount(count);
    await expect(figure.locator('tbody a').first()).toHaveAttribute('href', /^\/pt\/results\/(?!t-[a-f0-9]{12})[a-z0-9-]+/i);
  });
}

for (const [family, count, negative, positive] of [
  ['tracadores-do-desi-dr1', 9, '−215,07', '4,08'],
  ['crescimento-com-expansao-fixa', 5, '−0,74', '0,81']
] as const) {
  test(`the ${family} figure shows signed Δχ² for all ${count} configurations`, async ({page}) => {
    await page.goto(`/pt/results/families/${family}`);
    const figure = page.locator('.family-layout figure');
    await expect(figure).toHaveCount(1);
    await expect(figure.getByRole('link')).toHaveCount(count);
    await expect(figure.getByText(negative, {exact: true})).toBeVisible();
    await expect(figure.getByText(positive, {exact: true})).toBeVisible();
    await expect(figure.getByText('0', {exact: true})).toBeVisible();
    await expect(figure.getByText(/z efetivo/).first()).toBeVisible();
  });
}

test('families with qualitative results or only one value have no comparison figure', async ({page}) => {
  for (const family of ['robustez-da-escala-bao', 'exclusao-de-tracadores-bao', 'comparacao-entre-desi-dr1-e-dr2', 'direcao-do-ajuste-e-componentes-bao', 'exclusoes-individuais-e-fracao-de-materia', 'a-escala-de-2-3-mev-na-derivacao-holografica']) {
    await page.goto(`/pt/results/families/${family}`);
    await expect(page.locator('.family-layout figure')).toHaveCount(0);
  }
});

test('the eROSITA family compares the two values published in its one record', async ({page}) => {
  await page.goto('/pt/results/families/erosita-s8-em-funcao-do-redshift');
  const figure = page.locator('.family-layout figure');
  await expect(figure).toHaveCount(1);
  await expect(figure.locator('tbody td')).toHaveText(['2,18', '0,35']);
  await expect(figure.getByRole('table',{name:/significância nominal da inclinação .*σ/i})).toBeVisible();
});
