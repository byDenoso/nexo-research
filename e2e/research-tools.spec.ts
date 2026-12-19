import {expect,test} from '@playwright/test';

test.use({reducedMotion:'reduce'});

test('a campaign has the same destination in the menu and the catalogue', async ({page})=>{
  await page.goto('/pt/results?q=Hawking');
  const target='/pt/campaigns/cmb-hawking';
  await expect(page.locator('.site-matches a')).toHaveAttribute('href',target);
  await expect(page.locator('#catalogue-count')).toContainText('1 campanha');
  await expect(page.locator('#catalogue-count')).not.toContainText('0 de 17');
  await page.keyboard.press('Control+k');
  await page.locator('.site-menu input').fill('Hawking');
  await page.locator('.site-menu a[href="'+target+'"]').click();
  await expect(page.locator('h1')).toContainText('Hawking');
  await expect(page.locator('main a[href*="24908847"]')).toBeVisible();
});

test('the catalogue comparison survives sharing, refresh and locale changes', async ({page})=>{
  await page.goto('/pt/results/families/exclusao-de-faixas-de-redshift');
  await expect(page.locator('.cut-lead dd')).toHaveText(['94,2%','54,0%']);
  await page.getByText('Leitura técnica',{exact:true}).click();
  await expect(page.locator('.reading-text')).toContainText('no lugar da likelihood de CMB');
  const right=page.locator('#compare-runs select').last();
  await right.selectOption({index:2});
  const id=await right.inputValue();
  await expect(page).toHaveURL(/compare=T-/);
  await page.reload();
  await expect(right).toHaveValue(id);
  await page.locator('.language-switch').click();
  await expect(right).toHaveValue(id);
  await expect(page.locator('.cut-lead dd')).toHaveText(['94.2%','54.0%']);
});

test('a 2D projection offers measurement, filtering and recentering',async ({page})=>{
  await page.goto('/en/observatorio#estruturas');
  const map=page.locator('.desi-observatory');
  await map.getByRole('button',{name:'Explore in 2D'}).click();
  const stage=map.locator('.desi-stage');
  await expect(stage).toHaveAttribute('data-backend','canvas2d');
  await stage.press('Enter');
  await expect(map.getByText(/Nearest on screen/)).toBeVisible();
  await map.getByRole('checkbox',{name:'DESI DR1'}).uncheck();
  await expect(map.locator('.desi-layers output').first()).toHaveText('0');
  await map.getByRole('button',{name:'Zoom in'}).click();
  await map.getByRole('button',{name:'Reset camera'}).click();
  await expect(map.getByRole('button',{name:/rotation/i})).toHaveCount(0);
});
