import {test,expect} from '@playwright/test';

test.use({reducedMotion:'reduce'});
test('compares registered Planck ACT and SPT plates and changes the same sky position',async({page,isMobile})=>{
  await page.goto('/pt/observatorio#campo-cmb');
  const field=page.locator('#campo-cmb');
  const point=field.locator('output');
  await expect(point).toContainText('15,00°');
  const planck=field.getByRole('button',{name:/Marcar.*Planck/});
  await planck.press('ArrowLeft');
  const coord=await point.textContent();
  expect(coord).not.toContain('15,00°');
  const buttons=field.locator('button[aria-label^=Marcar]');
  await expect(buttons).toHaveCount(3);
  await field.getByRole('button',{name:'2×'}).click();
  await field.getByRole('button',{name:'Detalhes finos'}).click();
  if(isMobile)await field.getByRole('button',{name:'SPT',exact:true}).click();
  await expect(field.getByRole('button',{name:/Marcar.*SPT/})).toBeVisible();
  await expect(field.locator('img[src$="-fine.png"]')).toHaveCount(3);
  await expect(point).toHaveText(coord!);
  await field.getByRole('button',{name:'Centrar'}).click();
  await expect(point).toContainText('15,00°');
});

test('spectra retain published uncertainties through filter, keyboard and download',async({page})=>{
  await page.goto('/pt/observatorio#espectros');
  const section=page.locator('#espectros');
  await section.getByRole('slider').press('Home');
  await expect(section.locator('output')).toContainText('225,895 −132,369 / +533,062');
  await section.getByRole('button',{name:'TE',exact:true}).click();
  await section.getByRole('button',{name:'ℓ > 2500'}).click();
  await expect(section.getByRole('button',{name:/Planck/})).toBeDisabled();
  await section.getByRole('button',{name:/ACT DR6/}).click();
  await section.getByRole('slider').press('End');
  await expect(section.locator('output')).toContainText('-0,11 ± 0,13');
  await section.getByRole('button',{name:'EE',exact:true}).click();
  await section.getByRole('button',{name:'Tudo'}).click();
  await expect(section.getByRole('slider')).toHaveAttribute('max','212');
  for(const name of ['CSV','SVG','PNG']){
    const download=page.waitForEvent('download',{timeout:10000});
    await section.getByRole('button',{name,exact:true}).click();
    const file=await download;
    expect(file.suggestedFilename()).toContain('NEXO-CMB-EE-0-8000');
    expect(await file.failure()).toBeNull();
  }
});

test('the Local Group and CF4 have separate scales, selections and rotation',async({page})=>{
  await page.goto('/pt/research/local-group#grupo-local');
  const area=page.locator('#grupo-local');
  const menu=area.getByRole('combobox');
  await expect(menu.locator('option')).toHaveCount(130);
  await area.getByRole('button',{name:'Via Láctea',exact:true}).click();
  await expect(menu.locator('option')).toHaveCount(72);
  await menu.selectOption('lmc');
  await expect(area.locator('dd').filter({hasText:'49,59 kpc'})).toHaveCount(1);
  await area.getByRole('checkbox').uncheck();
  await expect(menu.locator('option')).toHaveCount(58);
  const sky=area.locator('svg[tabindex]');
  const x=await sky.locator('circle').last().getAttribute('cx');
  await sky.press('ArrowRight');
  await expect(sky.locator('circle').last()).not.toHaveAttribute('cx',x!);
  await area.getByRole('button',{name:'Andrômeda',exact:true}).click();
  await expect(menu).toHaveValue('m_031');
  await area.getByRole('button',{name:'Laniakea',exact:true}).click();
  await expect(sky).toContainText('4.079 células');
  await area.getByRole('slider').press('Home');
  await expect(sky).not.toContainText('4.079 células');
  await area.getByRole('slider').press('End');
  await area.getByRole('button',{name:'Grupo Local',exact:true}).click();
  await expect(menu).toHaveValue('mw');
  const download=page.waitForEvent('download',{timeout:10000});
  await area.getByRole('button',{name:'SVG',exact:true}).click();
  expect((await download).suggestedFilename()).toBe('NEXO-group-mw.svg');
});

test('English anchor links, mobile widths and theme keep the atlas inside the viewport',async({page,isMobile})=>{
  await page.goto('/en/observatorio');
  const nav=page.getByRole('navigation',{name:'Choose observation',exact:true});
  const group=nav.getByRole('link',{name:'Local Group',exact:true});
  await expect(group).toHaveAttribute('href','#grupo-local');
  await group.click();
  await expect(page).toHaveURL(/#grupo-local$/);
  await expect(page.locator('#grupo-local h3')).toHaveText('Milky Way');
  for(const width of isMobile?[320,390]:[768,1024,1440,1920]){
    await page.setViewportSize({width,height:900});
    for(const theme of ['light','dark']){
      await page.evaluate(t=>{document.documentElement.dataset.theme=t},theme);
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
    }
  }
});
