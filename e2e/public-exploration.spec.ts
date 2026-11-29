import {expect,test} from '@playwright/test';

test('institutional collections filter actual records and restore deep anchors',async({page})=>{
  await page.goto('/pt/projects');
  const projects=page.locator('.nx-explore-collection').first();
  const first=projects.locator('[data-explore-item]').first();
  const total=await projects.locator('[data-explore-item]').count();
  expect(total).toBeGreaterThan(0);
  const search=projects.getByRole('searchbox');
  await search.fill('sem correspondencia xyz 987654321');
  await expect(projects.getByText('Nenhum item corresponde à busca.')).toBeVisible();
  await expect(first).toBeHidden();
  await projects.getByRole('button',{name:'Limpar filtros'}).click();
  await expect(first).toBeVisible();
  await page.goto('/en/conhecimento');
  const atlas=page.locator('.nx-explore-collection');
  await atlas.getByRole('button',{name:'Local Group',exact:true}).click();
  await expect(page.locator('#grupo-local')).toBeVisible();
  await expect(page.locator('#expansao')).toBeHidden();
  const comparison=page.locator('#grupo-local .nx-knowledge-compare');
  const prior=await comparison.locator('.nx-knowledge-track > div').getAttribute('style');
  await comparison.getByRole('button',{name:'Wu and colleagues'}).click();
  await expect(comparison.locator('.nx-knowledge-track > div')).not.toHaveAttribute('style',prior!);
  await expect(comparison.getByRole('status')).toContainText('favours a merger');
  await page.locator('nav a[href="#expansao"]').click();
  await expect(page.locator('#expansao')).toBeVisible();
  await expect(page.locator('#expansao details')).not.toHaveAttribute('open','');
  await page.locator('#expansao summary').click();
  await expect(page.locator('#expansao details')).toHaveAttribute('open','');
});

test('data catalogue search retains every real dataset and controls are accessible',async({page})=>{
  await page.goto('/en/data');
  const table=page.locator('.nx-explore-collection').filter({has:page.locator('table')});
  const rows=table.locator('tbody tr');
  const name=await rows.first().locator('.data-mention-name').innerText();
  const original=await rows.count();
  expect(original).toBeGreaterThan(0);
  await table.getByRole('searchbox').fill(name);
  await expect(rows.first()).toBeVisible();
  await table.getByRole('searchbox').fill('nonexistent-archive-987654321');
  await expect(rows.first()).toBeHidden();
  await table.getByRole('button',{name:'Clear filters'}).click();
  await expect(rows.first()).toBeVisible();
  await expect(rows).toHaveCount(original);
  await page.goto('/pt/contact');
  await expect(page.getByRole('navigation',{name:'Conhecer o trabalho antes de entrar em contato'}).getByRole('link')).toHaveCount(3);
});

test('public methods present visual interactions without rendered formula blocks',async({page})=>{
  for(const locale of ['pt','en']){
    await page.goto(`/${locale}/methods`);
    await expect(page.locator('main .katex,main math')).toHaveCount(0);
    await expect(page.locator('main h1')).toBeVisible();
    const links=page.locator('.methods-index a');
    expect(await links.count()).toBeGreaterThan(4);
  }
});
