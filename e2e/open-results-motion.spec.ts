import {expect, test} from '@playwright/test';

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test.describe(reducedMotion, () => {
    test.use({reducedMotion});
    test('calibration and matter markers settle on the selected fits', async ({page}) => {
      await page.goto('/pt/resultados-abertos');
      const slider = page.getByRole('slider');
      const cursor = page.locator('.calibration-cursor');
      await slider.focus();
      await page.keyboard.press('End');
      await expect(cursor).toHaveAttribute('transform', 'translate(542 0)');
      const gains = await cursor.locator('circle').evaluateAll(nodes =>
        nodes.map(node => (196 - Number(node.getAttribute('cy'))) * 15 / 168));
      expect(gains[0]).toBeCloseTo(6.19715, 5);
      expect(gains[1]).toBeCloseTo(7.01813, 5);
      await page.keyboard.press('Home');
      await expect(cursor).toHaveAttribute('transform', 'translate(52 0)');
      await page.locator('.plot-control select').selectOption('0');
      const legend = page.locator('.plot-legend').last();
      await expect(legend).toContainText('0,33606');
      await expect(legend).toContainText('0,32908');
      if (reducedMotion === 'reduce') {
        const duration = await page.locator('.matter-shift').evaluate(el => getComputedStyle(el).transitionDuration);
        expect(duration).toBe('0s');
      }
    });
  });
}

test('the research narrative follows the selected reading position', async ({page}) => {
  await page.goto('/en/research/expansion');
  const steps = page.locator('[data-fit-step]');
  for (const [index,label] of [[0,'0 mmag'],[2,'30 mmag'],[1,'20 mmag']] as const) {
    await steps.nth(index).evaluate(el => el.scrollIntoView({behavior:'instant', block:'center'}));
    await expect(page.locator('.fit-reading-plate strong')).toHaveText(label);
  }
});
