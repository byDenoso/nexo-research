import {expect, test} from '@playwright/test';

for (const locale of ['pt', 'en']) {
  test(`publication status, topic ordering and project links in ${locale}`, async ({page, request}) => {
    await page.goto(`/${locale}/publications`);
    const archive = page.locator('section[aria-labelledby="preprints"]');
    const manuscripts = page.locator('section[aria-labelledby="manuscripts"]');
    const closed = page.locator('section[aria-labelledby="returned-withdrawn"]');
    await expect(archive.getByRole('heading', {name: 'Preprints'})).toBeVisible();
    await expect(archive.locator('li')).toHaveCount(1);
    await expect(archive.locator('li').first()).toHaveId('pantheon-transition');
    await expect(archive.locator('.inst-label')).toHaveText('Preprint · Zenodo');
    await expect(archive.getByRole('link', {name:/DOI/})).toHaveAttribute('href','https://doi.org/10.5281/zenodo.19433374');
    const submitted = locale === 'pt' ? 'Submetido' : 'Submitted';
    const inReview = locale === 'pt' ? 'Em avaliação editorial' : 'Under editorial review';
    await expect(manuscripts.locator('.inst-label')).toHaveText([
      `${submitted} · Physics of the Dark Universe`,
      `${inReview} · The Astrophysical Journal`,
      `${submitted} · MNRAS Letters`,
      `${inReview} · New Astronomy`,
      `${inReview} · Astronomy and Computing`,
      `${submitted} · Monthly Notices of the Royal Astronomical Society`,
    ]);
    await expect(closed.locator('#m31-gaia-dr4-rnaas .inst-label')).toHaveText(
      `${locale === 'pt' ? 'Devolvido ao autor' : 'Returned to author'} · Research Notes of the AAS`,
    );
    await expect(closed.locator('#andromeda-proper-motion .inst-label')).toHaveText(
      `${locale === 'pt' ? 'Retirado' : 'Withdrawn'} · New Astronomy`,
    );
    await expect(manuscripts.locator('#camb-next').getByRole('link', {name: 'Preprint · SSRN'})).toHaveAttribute('href', 'https://doi.org/10.2139/ssrn.7738818');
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
