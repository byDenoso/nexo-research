import {expect, test} from '@playwright/test';

test('scrolling the catalogue does not download unopened analyses', async ({page}) => {
  const analysisRequests: string[] = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.searchParams.has('_rsc') && /^\/(pt|en)\/results\/(families\/)?[^/]+$/.test(url.pathname)) {
      analysisRequests.push(url.pathname);
    }
  });
  await page.goto('/pt/results');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion', '');
  const rows = page.locator('.nx-question-index article');
  const count=Number(await page.locator('.nx-catalogue-head dd').first().textContent());
  expect(count).toBeGreaterThan(0);
  await expect(rows).toHaveCount(Math.min(count,24));
  for (const row of await rows.all()) await row.scrollIntoViewIfNeeded();
  // Leave time for any viewport-driven Next.js prefetch jobs to run.
  await page.waitForTimeout(750);
  expect(analysisRequests).toEqual([]);
  const link = rows.first().getByRole('heading').getByRole('link');
  const href = await link.getAttribute('href');
  await link.click();
  await expect(page).toHaveURL(new RegExp(href! + '$'));
  await expect(page.locator('main h1')).toBeVisible();
});
