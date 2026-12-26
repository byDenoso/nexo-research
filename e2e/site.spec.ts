import {expect, test} from '@playwright/test';
import {getBuildDate, getManifest, getResults, getUpdates} from '../src/lib/data';
import {getFamilies} from '../src/lib/families';
import {href} from '../src/lib/seo';
import {PAGE_SIZE} from '../src/lib/search';

import {MAIN_OF} from '../src/lib/main-questions';
const questions = getFamilies(getResults());
const families = questions.filter(f => !MAIN_OF[f.slugs.en]).length;
const catalogue = getManifest().catalogue;
const allFamilies = `${families} de ${families}`;

const ROUTES = ['', '/autor', '/research/expansion', '/research', '/results', '/campaigns', '/publications', '/projects', '/methods', '/data', '/code', '/updates', '/about', '/contact', '/conhecimento', '/observatorio', '/resultado-vivo'];

test('root redirects to the visitor language', async ({request}) => {
  const pt = await request.get('/', {maxRedirects: 0, headers: {'accept-language': 'pt-BR,pt;q=0.9'}});
  expect([307, 308]).toContain(pt.status());
  expect(pt.headers().location).toMatch(/\/pt$/);
  const en = await request.get('/', {maxRedirects: 0, headers: {'accept-language': 'en-US,en;q=0.9'}});
  expect(en.headers().location).toMatch(/\/en$/);
});

test('the home and menu expose the catalogue and bibliography in each language', async ({page, request}) => {
  for (const locale of ['pt', 'en']) {
    await page.goto(`/${locale}`);
    const catalogue = page.locator('main [data-results-cta]');
    await expect(catalogue).toHaveAccessibleName(locale === 'pt' ? 'Explorar resultados' : 'Explore results');
    await expect(catalogue).toHaveAttribute('href', `/${locale}#latest`);
    await expect(page.locator(`header a[href="/${locale}#campaigns"]`)).toHaveCount(2);
    await expect(page.locator('footer nav')).toHaveCount(0);
    await expect(page.locator(`footer a[href="/${locale}#main"]`)).toHaveCount(1);
    await expect(page.locator(`#archive a[href="/${locale}/results"]`)).toHaveCount(1);
    await expect(page.locator('a[href*="/resultados-abertos"]')).toHaveCount(0);
    expect((await request.get(`/${locale}/publications`)).status()).toBe(200);
  }
});

for (const locale of ['pt', 'en'] as const) {
  for (const route of ROUTES) {
    test(`${locale}${route || '/'} renders with one h1, canonical and alternates`, async ({page}) => {
      const path = href(locale, route);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('html')).toHaveAttribute('lang', locale === 'pt' ? 'pt-BR' : 'en');
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${path}$`));
      await expect(page.locator('link[rel="alternate"][hreflang]').first()).toBeAttached();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test('results page filters, paginates and links to a detail page', async ({page}) => {
  await page.goto('/pt/results');
  await expect(page.getByRole('status').filter({hasText: 'exibidas'})).toContainText(`${Math.min(families,PAGE_SIZE)} de ${families}`);
  for (let i=PAGE_SIZE; i<families; i+=PAGE_SIZE) await page.getByRole('button', {name: 'Mostrar mais'}).click();
  await expect(page.getByRole('status').filter({hasText: 'exibidas'})).toContainText(allFamilies);
  await page.getByLabel('Buscar').fill('DESI');
  const shown = page.getByRole('status').filter({hasText: 'exibidas'});
  await expect(shown).toContainText('registros nos grupos');
  await page.getByLabel('Buscar').fill('zzzz-no-match');
  await expect(page.getByText('Nenhum registro encontrado.')).toBeVisible();
  await page.getByRole('button', {name: 'Limpar filtros'}).click();
  await page.getByRole('heading', {level: 3}).first().getByRole('link').click();
  await expect(page).toHaveURL(/\/pt\/results\/families\//);
  await expect(page.getByRole('link',{name:'Consultar análise'})).toBeVisible();
  // The first family may have just one run. Open a known multi-run family for comparison.
  await page.goBack();
  await page.locator('.nx-question-index h3 a[href="/pt/results/families/exclusao-de-tracadores-bao"]').click();
  await expect(page.getByRole('heading',{name:'Comparar execuções'})).toBeVisible();
  const tracerRuns = questions.find(f=>f.slugs.en==='bao-tracer-exclusion')!.records;
  await expect(page.locator('#compare-runs select').first().locator('option')).toHaveCount(tracerRuns.length);
});

test.describe('initial results', () => {
  test.use({javaScriptEnabled: false});
  test('the first page is readable before browser scripts run', async ({page}) => {
    await page.goto('/pt/results');
    const records = page.getByRole('main').getByRole('article');
    await expect(records).toHaveCount(Math.min(families,PAGE_SIZE));
    await expect(records.first().getByRole('heading').getByRole('link')).toHaveAttribute('href', /\/pt\/results\/families\//);
  });
});

test.describe('catalogue without scripts', () => {
  test.use({javaScriptEnabled: false});
  test('every family is reachable through server-rendered pages', async ({page}) => {
    await page.goto('/pt/results');
    if (families <= PAGE_SIZE) {
      await expect(page.locator('.nx-question-index a[href*="/results/families/"]')).toHaveCount(questions.length);
      await expect(page.getByRole('link', {name: 'Mostrar mais'})).toHaveCount(0);
      return;
    }
    await page.getByRole('link', {name: 'Mostrar mais'}).click();
    await expect(page).toHaveURL(/\/pt\/results\/page\/2$/);
    await expect(page.getByRole('main').getByRole('article')).toHaveCount(Math.min(PAGE_SIZE, families - PAGE_SIZE));
    await expect(page.locator('h1')).toHaveCount(1);
    await page.getByRole('link', {name: /Página anterior/}).click();
    await expect(page).toHaveURL(/\/pt\/results$/);
  });
});

test('search ignores accents and reads the editorial family titles', async ({page}) => {
  await page.goto('/pt/results');
  await expect(page.locator('.nx-question-index article')).toHaveCount(Math.min(families,PAGE_SIZE));
  const shown = page.getByRole('status').filter({hasText: 'exibidas'});
  await page.getByLabel('Buscar').fill('tracadores');
  await expect(shown).not.toContainText(allFamilies);
  await expect(page.locator('h3 a[href="/pt/results/families/exclusao-de-tracadores-bao"]')).toHaveText('Diferentes mapas de galáxias contam a mesma história?');
  await page.getByLabel('Buscar').fill('CONCENTRACAO do sinal');
  await expect(page.locator('h3 a[href="/pt/results/families/concentracao-do-sinal-por-redshift"]')).toHaveText('Em que parte da amostra aparece o sinal?');
});

test('home links name the analysis they open', async ({page}) => {
  for (const locale of ['pt', 'en']) {
    await page.goto(`/${locale}`);
    const names = await page.getByRole('main').getByRole('link').evaluateAll(nodes => nodes.map(node => (node as HTMLElement).innerText.replace(/\s+/g, ' ').trim()));
    const repeated = names.filter((name, index) => name && names.indexOf(name) !== index && !/^T-[0-9a-f]{12}$/.test(name));
    expect(repeated).toEqual([]);
  }
});

test('a highlighted record carries its dossier and its own figure', async ({page}) => {
  await page.goto('/pt/results/t-05ae703af393');
  const dossier = page.getByRole('complementary', {name: 'Fontes e código'});
  await expect(dossier).toContainText('DES-SN5YR');
  await expect(page.locator('#method')).toContainText('BAO do DESI DR2 fixas e prior Ωm = 0,3 ± 0,01 no lugar da likelihood de CMB.');
  await expect(page.locator('#method')).not.toContainText('radiação cósmica de fundo são mantidas fixas');
  await expect(page.locator('#method .record-correction')).toContainText('Correção sobre o CMB');
  await expect(page.locator('#method .record-correction')).toContainText('prior em Ωm adotado no lugar da likelihood de CMB');
  await expect(page.locator('#rerun tbody tr')).toHaveCount(8);
  await expect(dossier.getByRole('link', {name: /arXiv:2401\.02929/})).toHaveAttribute('href', 'https://arxiv.org/abs/2401.02929');
  const analysisDate = dossier.getByText('Data da análise · Data não informada na fonte', {exact: true});
  await expect(analysisDate).toBeVisible();
  await expect(analysisDate.locator('time')).toHaveCount(0);
  await expect(page.locator('.nx-plot-emphasis')).toHaveCount(1);
  await page.getByRole('link', {name: 'Condições e método'}).click();
  await expect(page).toHaveURL(/#method$/);
  await page.goto('/en/results/t-0e94e9e2951b');
  await expect(page.locator('.record-figure .pair tbody td')).toHaveText(['2.18', '0.35']);
  await expect(page.locator('.record-figure .pair output')).toHaveText('2.18 σ');
});

test('the catalogue opens a family or the selected run directly', async ({page}) => {
  await page.goto('/en/results');
  const family = page.locator('li[data-family="redshift-concentration"]');
  await expect(family.getByRole('link', {name: /^Read a run for/})).toHaveAttribute('href', /^\/en\/results\/[^/]+$/);
  await family.getByRole('heading').getByRole('link').click();
  await expect(page).toHaveURL('/en/results/families/redshift-concentration');
  await expect(page.locator('.journal-measure strong')).toHaveText('44%');
  await expect(page.locator('.journal-group summary')).toContainText('16 records on this page · 63 in this group');
  await page.locator('.journal-group summary').click();
  await page.locator('.journal-group a[href$="/redshift-exclusion"]').click();
  await expect(page).toHaveURL('/en/results/families/redshift-exclusion');
  await expect(page.locator('main .sens-dot')).toHaveCount(34);
});

test('the code page lists the public repositories and how to run the validator tests', async ({page}) => {
  await page.goto('/pt/code');
  await expect(page.getByText('Código de análise ainda não publicado.')).toHaveCount(0);
  const repos = page.locator('.inst-repos > li');
  await expect(repos).toHaveCount(3);
  await expect(repos.first().getByRole('link', {name: 'nexo-guard'})).toHaveAttribute('href', 'https://github.com/byDenoso/nexo-research/tree/main/software/nexo-guard');
  await expect(page.getByRole('main')).toContainText('python test_nexo_v32.py');
});

test('institute, projects, data and updates carry the institutional content', async ({page, request}) => {
  await page.goto('/pt/about');
  for (const name of ['Missão', 'Integridade', 'Direção', 'Como citar']) await expect(page.getByRole('heading', {name, exact: true})).toBeVisible();
  await page.goto('/pt/projects');
  await expect(page.locator('.inst-projects > li')).toHaveCount(8);
  await expect(page.locator('.inst-projects > li').filter({hasText: 'Grupo Local'})).toContainText('Em andamento');
  await page.goto('/en/data');
  await expect(page.locator('#cite')).toContainText('NEXO Research Institute (2026). Public catalogue of cosmological tests');
  await expect(page.getByRole('link', {name: 'Download public catalogue (JSON)'})).toHaveAttribute('href', '/atlas-public.json');
  await expect(page.getByRole('link', {name: 'Download additional summaries (JSON)'})).toHaveAttribute('href', '/public-test-summaries.json');
  await page.goto('/pt/updates');
  await expect(page.locator('.inst-log > li')).toHaveCount(getUpdates().length);
  const feed = await request.get('/feed.xml');
  expect(feed.status()).toBe(200);
  expect(feed.headers()['content-type']).toContain('application/atom+xml');
  expect(await feed.text()).toContain('<title>Validation rules published</title>');
});

test('no page states how the calculations are automated beyond the methods wording', async ({page}) => {
  for (const path of ['/pt', '/pt/about', '/pt/projects', '/pt/research', '/en/about', '/en/projects']) {
    await page.goto(path);
    await expect(page.getByRole('main')).not.toContainText(/agente|agent|inteligência artificial|artificial intelligence/i);
  }
});

test('the compact menu opens and navigates with the keyboard', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/pt');
  const menu = page.locator('details.site-menu');
  await menu.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('open', '');
  const link = menu.getByRole('link', {name: 'Métodos', exact: true});
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/pt\/methods$/);
});

test('result filters are labelled and operable from the keyboard', async ({page}) => {
  await page.goto('/pt/results');
  await expect(page.locator('.nx-question-index article')).toHaveCount(Math.min(families,PAGE_SIZE));
  const toggle = page.getByRole('button', {name: 'Filtros +', exact: true});
  if (await toggle.isVisible()) await toggle.press('Enter');
  const survey = page.getByLabel('Levantamento mencionado');
  await survey.focus();
  await survey.selectOption('Planck');
  await expect(page).toHaveURL(/survey=Planck/);
  await expect(page.getByRole('status').filter({hasText: 'exibidas'})).not.toContainText(allFamilies);
});

test('line filter from the research page is honoured', async ({page}) => {
  await page.goto('/en/results?line=local-group');
  await expect(page.getByRole('status').filter({hasText: 'shown'})).toContainText(`1 of ${families} questions shown`);
  await expect(page.getByRole('heading', {name: /Milky Way–Andromeda/})).toBeVisible();
});

test('methods page presents a visual guided investigation without equations', async ({page}) => {
  await page.goto('/en/methods');
  await expect(page.locator('.katex')).toHaveCount(0);
  const journey=page.getByRole('region',{name:'Follow the path of an investigation'});
  await expect(journey.getByRole('button',{name:'Imagine a question'})).toHaveAttribute('aria-pressed','true');
  await journey.getByRole('button',{name:'Next stage'}).click();
  await expect(journey.getByRole('button',{name:'Choose observations'})).toHaveAttribute('aria-pressed','true');
});

test('guided investigation works on mobile with the keyboard', async ({page}) => {
  await page.setViewportSize({width: 360, height: 800});
  await page.goto('/en/methods');
  const next=page.getByRole('button',{name:'Next stage'});
  await next.focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('button',{name:'Choose observations'})).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});

test('the methods index opens the existing test section by keyboard', async ({page}) => {
  await page.goto('/en/methods');
  const link = page.getByRole('navigation', {name: 'On this page'}).getByRole('link', {name: 'Tests', exact: true});
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/en\/methods#tests$/);
  await expect(page.getByRole('heading', {name: 'Tests', exact: true})).toBeInViewport({timeout: 20000});
});

test('public update dates are consistent across the site and independent of the scientific snapshot', async ({page}) => {
  const date = getBuildDate();
  for (const locale of ['pt', 'en']) {
    const label = locale === 'pt' ? 'Versão do site' : 'Site build';
    await page.goto('/'+locale+'/results');
    const facts = page.locator('.nx-catalogue-head dl');
    await expect(facts.getByText(label, {exact:true})).toBeVisible();
    await expect(facts.locator('time')).toHaveCount(1);
    await expect(facts.locator('time')).toHaveAttribute('datetime', date);
    await expect(page.getByRole('main')).not.toContainText(/em andamento|pesquisa ativa/i);
    await page.goto('/'+locale+'/data');
    const sources = page.locator('#snap').locator('..');
    await expect(sources).toContainText(label);
    await expect(sources.locator('time')).toHaveCount(1);
    await expect(sources.locator('time')).toHaveAttribute('datetime', date);
    await expect(sources).not.toContainText(/Última entrada editorial|Latest catalogue entry|Data do último registro|Latest record date|Revisão desta página|Page revision/i);
  }
});

test('the DES-SN5YR interval record explains its exploratory result', async ({page}) => {
  await page.goto('/pt/results/sensibilidade-ao-redshift-des-sn5yr-e-union3');
  await expect(page.getByRole('main')).toContainText('94,2%');
  await expect(page.getByText(/Data do registro público/).first()).toBeVisible();
});

test.describe('theme', () => {
  test.use({colorScheme: 'dark'});
  test('theme toggle switches and persists', async ({page}) => {
  await page.goto('/pt');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', {name: 'Alternar tema'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test('language switch keeps the page', async ({page}) => {
  await page.goto('/pt/methods');
  await page.getByRole('link', {name: /Idioma: EN/}).click();
  await expect(page).toHaveURL(/\/en\/methods$/);
});

test('security headers are present and no private routes are reachable', async ({request}) => {
  const response = await request.get('/pt');
  expect(response.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(response.headers()['x-content-type-options']).toBe('nosniff');
  for (const path of ['/api/atlas-cockpit', '/api/atlas-session', '/cockpit']) expect((await request.get(path)).status()).not.toBe(200);
});

test('sitemap lists localized scientific families', async ({request}) => {
  const body = await (await request.get('/sitemap.xml')).text();
  const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1] ?? '');
  expect(locs.filter(loc => loc.includes('/results/families/')).length).toBeGreaterThan(10);
  expect(locs.filter(loc => /\/results\/t-[a-f0-9]+/.test(loc)).length).toBe(0);
  const dates = new Set([...body.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(match => match[1]));
  expect(dates.size).toBeGreaterThan(1);
});

test('keyboard users reach the main content through the skip link', async ({page}) => {
  await page.goto('/en');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', {name: 'Skip to content'})).toBeFocused();
});

test('the private area is only a redirect to the existing Cockpit', async ({request}) => {
  for (const path of ['/privado', '/pt/privado', '/en/privado']) {
    const response = await request.get(path, {maxRedirects: 0});
    expect([307, 308]).toContain(response.status());
    expect(response.headers().location).toBe('https://nexo-one-two.vercel.app/cockpit');
  }
});

test('language switch preserves records and URL filters', async ({page}) => {
  await page.goto('/pt/results?line=expansion&survey=DES-SN5YR&q=DESI');
  await page.getByRole('link', {name: 'Idioma: EN'}).click();
  await expect(page).toHaveURL(/\/en\/results\?/);
  await expect(page.getByRole('searchbox', {name: 'Search'})).toHaveValue('DESI');
  await page.goto('/pt/results/t-05ae703af393');
  await page.getByRole('link', {name: 'Idioma: EN'}).click();
  await expect(page).toHaveURL(/\/en\/results\/redshift-sensitivity-des-sn5yr-and-union3$/);
});

test('the homepage is responsive and shows a sourced result with the original DESI field', async ({page}) => {
  for (const width of [360,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    await page.goto('/pt');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expect(page.locator('main figure[data-burst]')).toBeVisible();
    await expect(page.locator('#featured-result figure')).toBeVisible();
    await expect(page.locator('main canvas')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    await page.getByRole('button',{name:'DESI',exact:true}).click();
    const sky=page.locator('[data-hero] picture img');
    await expect(sky).toHaveAttribute('src','/imagery/desi-hero.jpg');
    await expect.poll(()=>sky.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
    expect(await sky.evaluate((img:HTMLImageElement)=>img.currentSrc)).toMatch(/desi-hero-(960|1440|1800)\.webp$/);
    await expect(page.getByRole('link', {name: 'Dados e figuras no Zenodo'})).toBeVisible();
    await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
  }
});


test('Open Graph image and favicon resolve without locale redirects', async ({request}) => {
  const og = await request.get('/opengraph-image', {maxRedirects: 0});
  expect(og.status()).toBe(200);
  expect(og.headers()['content-type']).toContain('image/png');
  const favicon = await request.get('/favicon.ico', {maxRedirects: 0});
  expect(favicon.status()).toBe(200);
  expect(favicon.headers()['content-type']).toMatch(/image|icon/);
});

test('public editorial summaries remain distinct from the Tower snapshot', async ({page, request}) => {
  const tower = await (await request.get('/atlas-public.json')).json();
  const supplements = await (await request.get('/public-test-summaries.json')).json();
  expect(tower.tests).toHaveLength(catalogue.tests - catalogue.supplements);
  expect(supplements).toHaveLength(catalogue.supplements);
  await page.goto('/pt/data');
  await expect(page.locator('#snap').locator('..')).toContainText(`${catalogue.tests} registros públicos`);
  await expect(page.locator('#snap').locator('..')).toContainText(`${catalogue.tests - catalogue.supplements} no catálogo de testes`);
  await page.goto('/pt/results/t-f468ceab845d');
  const source = page.getByRole('complementary', {name: 'Dados e proveniência'});
  await expect(source).toContainText('Análise do NEXO sobre dados públicos');
  await expect(source.getByRole('link', {name: /Zenodo/}).first()).toHaveAttribute('href', 'https://doi.org/10.5281/zenodo.24455170');
  await expect(source).not.toContainText('atlas-public.json');
  await expect(page.locator('.evidence-explained')).toContainText('Análise registrada');
  await expect(page.locator('.status-badge, .outcome-tag')).toHaveCount(0);
});

test('public pages use prose instead of decorative scientific status tags', async ({page}) => {
  for (const lang of ['pt', 'en']) {
    for (const route of ['', '/results', '/results/page/2', '/results/families/redshift-exclusion', '/results/t-f468ceab845d', '/results/t-05ae703af393']) {
      await page.goto('/' + lang + route);
      await expect(page.locator('.status-badge, .outcome-tag, .family-tag')).toHaveCount(0);
    }
    await expect(page.locator('.nx-status')).toContainText(lang === 'pt' ? 'Análise registrada' : 'Documented analysis');
  }
});
