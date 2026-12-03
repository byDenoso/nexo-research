import {expect, test} from '@playwright/test';

for (const locale of ['pt', 'en']) {
  test(`publication status, topic ordering and project links in ${locale}`, async ({page, request}) => {
    await page.goto(`/${locale}/publications`);
    const archive = page.locator('section[aria-labelledby="preprints"]');
    const manuscripts = page.locator('section[aria-labelledby="manuscripts"]');
    await expect(archive.getByRole('heading', {name: 'Preprints'})).toBeVisible();
    await expect(archive.locator('li')).toHaveCount(1);
    await expect(archive.locator('li').first()).toHaveId('pantheon-transition');
    await expect(archive.locator('li').first()).toContainText(/preprint/i);
    await expect(archive.getByRole('link', {name:/DOI/})).toHaveAttribute('href','https://doi.org/10.5281/zenodo.19433374');
    await expect(manuscripts.locator('li')).toHaveCount(4);
    await expect(manuscripts.locator('li').first()).toHaveId('pantheon-redshift-step');
    for (const row of await manuscripts.locator('li').all()) {
      await expect(row.locator('.inst-label')).toHaveText(locale === 'pt' ? 'Manuscrito' : 'Manuscript');
    }
    const ids = await page.locator('li[id]').evaluateAll(nodes => nodes.map(n => n.id));
    await page.goto(`/${locale}/projects`);
    const papers = page.locator('[data-project-publications] a');
    const items = await papers.evaluateAll(nodes => nodes.map(n => (n as HTMLAnchorElement).hash.slice(1)));
    expect(new Set(items)).toEqual(new Set(ids));
    await expect(page.getByText(/Sem registro público|No public record/)).toHaveCount(0);
    await expect(page.locator('#h0-tension')).toHaveCount(0);
    const synthesis = page.locator('#dark-energy-expansion [data-project-results]');
    await expect(synthesis.getByRole('link')).toHaveCount(1);
    await expect(synthesis.getByRole('link')).toHaveAttribute('href', `/${locale}/results`);
    await expect(synthesis).toContainText(/\d+ (registros públicos de variantes|public variant records)/);
    for (const list of await page.locator('details[data-project-results], [data-project-publications]').all()) {
      expect(await list.locator('a').count()).toBeGreaterThan(0);
      await expect(list.locator('summary')).toContainText(`(${await list.locator('a').count()})`);
    }
    const example = await page.locator('details[data-project-results] a').first().getAttribute('href');
    expect((await request.get(example!)).status()).toBe(200);
  });
}
