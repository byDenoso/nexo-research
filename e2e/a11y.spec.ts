import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';

const PAGES = ['/pt/results/t-0e94e9e2951b','/pt/observatorio','/en/observatorio','/pt/resultado-vivo','/pt', '/en', '/pt/results', '/en/results', '/en/results/t-05ae703af393', '/pt/results/t-9cdf8dcdf082', '/en/methods', '/pt/data', '/en/data', '/pt/research', '/en/research', '/en/contact',
  '/pt/publications', '/en/publications', '/pt/campaigns', '/en/campaigns',
  ...['pt','en'].flatMap(locale=>['tnos','quadruples','dusty-giants','compact-red'].map(id=>'/'+locale+'/campaigns/'+id)),
  '/en/author', '/pt/projects', '/en/projects', '/pt/research/expansion', '/pt/results/families/exclusao-de-faixas-de-redshift', '/en/results/families/bao-prior', '/pt/results/t-05ae703af393', '/en/results/t-0e94e9e2951b', '/pt/results/page/2', '/pt/code'];

for (const scheme of ['dark', 'light'] as const) {
  test.describe(scheme, () => {
    test.use({colorScheme: scheme});
    // The observatory defaults to dark; explicitly exercise both persisted themes.
    test.beforeEach(async ({page}) => {
      await page.addInitScript(theme => localStorage.setItem('nexo-theme', theme), scheme);
    });
    for (const path of PAGES) {
      test(`${path} has no WCAG 2.2 AA violations`, async ({page}) => {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        // Open disclosures so their content is audited too.
        await page.evaluate(() => document.querySelectorAll('main details').forEach(node => node.setAttribute('open', '')));
        const results = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.map(item => `${item.id}: ${item.nodes.slice(0, 2).map(node => node.target.join(' ')).join(' | ')}`)).toEqual([]);
      });
    }
  });
}
