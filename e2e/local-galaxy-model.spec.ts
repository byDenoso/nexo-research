import {test,expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {type Locator} from '@playwright/test';

test.use({reducedMotion:'reduce'});
async function centers(sky:Locator,mode:'galaxies'|'points'){
  return sky.locator(mode==='galaxies'?'[data-galaxy]':'[data-point]').evaluateAll((nodes,mode)=>
    Object.fromEntries(nodes.map(n=>{
      if(mode==='points'){const c=n.querySelector('circle:last-child')!;return [n.getAttribute('data-point'),[Number(c.getAttribute('cx')),Number(c.getAttribute('cy'))]]}
      return [n.getAttribute('data-galaxy'),n.getAttribute('transform')!.slice(10,-1).split(' ').map(Number)];
    })),mode);
}
test('morphology and point modes share every centre, selection, uncertainty and downloadable data',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/pt/research/local-group#grupo-local');
  const map=page.locator('#grupo-local'),sky=map.locator('svg[tabindex]'),menu=map.getByRole('combobox');
  await expect(map.getByRole('button',{name:'Galáxias',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(sky.locator('[data-model=open]')).toHaveCount(16);
  await menu.selectOption('lmc');
  const details=await map.locator('dl').innerText();
  expect(details).toContain('49,59 kpc');
  for(let i=0;i<2;i++){
    const before=await centers(sky,'galaxies');
    expect(Object.keys(before)).toHaveLength(130);
    await map.getByRole('button',{name:'Pontos',exact:true}).click();
    expect(await centers(sky,'points')).toEqual(before);
    expect(await map.locator('dl').innerText()).toBe(details);
    await map.getByRole('button',{name:'Galáxias',exact:true}).click();
    await sky.press('ArrowRight');
  }
  await map.getByRole('checkbox').uncheck();
  await expect(menu.locator('option')).toHaveCount(114);
  await expect(sky.locator('[data-model=open]')).toHaveCount(0);
  const dl=page.waitForEvent('download');await map.getByRole('link',{name:'JSON'}).click();
  expect(createHash('sha256').update(await readFile((await (await dl).path())!)).digest('hex')).toBe('6a386e3ea4cc8fdf372857aafbcd913a68afb1371c44f9c7e53e7031e1cd0cf4');
  await map.getByRole('button',{name:'Laniakea',exact:true}).click();
  await expect(sky.locator('[data-model]')).toHaveCount(0);
  await expect(sky).toContainText('4.079 células');
  await expect(map.getByRole('slider')).toBeVisible();
  await page.goto('/pt/observatorio#grupo-local');
  await expect(sky).toHaveAttribute('data-render','points');
  await expect(map.getByRole('button',{name:'Galáxias',exact:true})).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('orbits a model, flies to it, pans, resets and exports a self-contained plate',async({page})=>{
  await page.goto('/en/research/local-group#grupo-local');
  const map=page.locator('#grupo-local'),sky=map.locator('svg[tabindex]'),menu=map.getByRole('combobox');
  const model=sky.locator('[data-galaxy=m_031]');
  const matrix=await model.locator('use').getAttribute('transform');
  await sky.press('ArrowRight');await expect(model.locator('use')).not.toHaveAttribute('transform',matrix!);
  await menu.selectOption('m_031');
  await map.getByRole('button',{name:'Visit selection'}).click();
  await expect(model.locator('[data-resolved]')).toHaveCount(1);
  const at=await model.getAttribute('transform');await sky.press('d');
  await expect(model).not.toHaveAttribute('transform',at!);
  await expect(map.getByText('Illustrative models',{exact:true})).toBeVisible();
  for(const ext of ['SVG','PNG']){
    const dl=page.waitForEvent('download');await map.getByRole('button',{name:ext,exact:true}).click();
    const entry=await dl;expect(entry.suggestedFilename()).toBe('NEXO-group-m_031.'+ext.toLowerCase());
    const bytes=await readFile((await entry.path())!);
    if(ext==='SVG'){const xml=bytes.toString();expect(xml.match(/data:image\/webp;base64,/g)).toHaveLength(5);expect(xml).toContain('illustrative shapes');expect(xml).not.toContain('href="/imagery/local-group/')}
    else {expect(bytes.subarray(1,4).toString()).toBe('PNG');expect(bytes.length).toBeGreaterThan(25000)}
  }
  await sky.press('Home');await expect(menu).toHaveValue('mw');
  await expect(sky.locator('[data-resolved]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
