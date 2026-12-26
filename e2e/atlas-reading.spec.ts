import {test, expect} from '@playwright/test';

for (const locale of ['pt','en'] as const) {
  const pt = locale === 'pt';
  test(`${locale}: the atlas plate is uncropped, static, labelled and independent of scroll`, async ({page}) => {
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/' + locale);
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    await page.getByRole('button',{name:'DESI',exact:true}).click();
    const image = page.locator('[data-hero] picture img');
    await image.evaluate(node => (node as HTMLImageElement).decode());
    await expect(image).toHaveCSS('animation-name', 'none');
    await expect(image).toHaveCSS('object-fit', 'contain');
    await expect(page.locator('main video,main canvas')).toHaveCount(0);
    const open = page.getByRole('button', {name:pt?'Ampliar campo':'Enlarge field'});
    await expect(open).toHaveAccessibleDescription(pt?/31\.845 galáxias/:/31,845 galaxies/);
    const width = (await image.boundingBox())!.width;
    await page.mouse.wheel(0, 165);
    await expect(image).toHaveCSS('transform', 'none');
    expect((await image.boundingBox())!.width).toBeCloseTo(width, 1);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('.nx-progress')).toBeHidden();
    await expect(open).toHaveCSS('animation-name','none');
  });

  test(`${locale}: the overview navigates, recentres and resets on Escape`, async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/' + locale);
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    const open = page.getByRole('button', {name:pt?'Ampliar campo':'Enlarge field'});
    await open.press('Enter');
    const dialog = page.getByRole('dialog');
    const viewport = dialog.getByRole('region');
    const centre = dialog.getByRole('button',{name:pt?'Centralizar campo ampliado':'Centre the enlarged field'});
    await expect(centre).toBeDisabled();
    await dialog.getByRole('button',{name:'4×'}).click();
    await expect(centre).toBeEnabled();
    const fraction = () => viewport.evaluate(e => (e.scrollLeft + e.clientWidth/2)/e.scrollWidth);
    await expect.poll(fraction).toBeCloseTo(.5, 2);
    await centre.click({position:{x:5,y:10}});
    await expect.poll(fraction).toBeLessThan(.35);
    await centre.press('Enter');
    await expect.poll(fraction).toBeCloseTo(.5, 2);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    await open.press('Enter');
    await expect(centre).toBeDisabled();
    await expect(dialog.getByRole('button', {name:'1×'})).toHaveAttribute('aria-pressed','true');
  });

  test(`${locale}: the compact Pantheon+ plate keeps 648 and 352 groups of ten`, async ({page}) => {
    await page.goto('/' + locale);
    const figure = page.locator('[data-feature-study] figure');
    await expect(figure.locator('figcaption')).toContainText(pt?'10 simulações':'10 simulations');
    await expect(figure.locator('li b')).toHaveText(pt?['6.480','3.520']:['6,480','3,520']);
    const matrix = figure.locator('svg[role=img]');
    await expect(matrix.locator('pattern')).toHaveCount(2);
    await expect(matrix.locator('circle')).toHaveCount(2);
    const groups = await matrix.evaluate(node => {
      const point = (node as SVGSVGElement).createSVGPoint();
      return Array.from(node.querySelectorAll('path')).map(path => {
        let count = 0;
        for(let y=4;y<160;y+=8) for(let x=4;x<400;x+=8) {
          point.x=x; point.y=y;
          if (path.isPointInFill(point)) count++;
        }
        return count;
      });
    });
    expect(groups).toEqual([648,352]);
    const note = page.locator('[data-feature-study] details');
    await note.locator('summary').press('Enter');
    await expect(note.locator('p')).toContainText(pt?'maior sinal entre os 62 cortes':'largest signal across all 62 cuts');
  });

  test(`${locale}: all four observatory plates lead to their own dataset`, async ({page}) => {
    await page.goto('/' + locale);
    const section = page.locator('[aria-labelledby=observing-title]');
    const targets = ['estruturas','cmb','campo-cmb','grupo-local'];
    for (const [i, id] of targets.entries()) {
      const button = section.getByRole('button').nth(i);
      await button.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect(section.getByRole('link')).toHaveAttribute('href',`/${locale}/observatorio#${id}`);
      await expect(section.getByRole('img')).toHaveAccessibleName(await button.innerText());
    }
  });
}

test('the chapter ink and observatory frame move without moving data', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/pt');
  await expect(page.locator('html')).toHaveAttribute('data-lab-motion', '');
  const chapter=page.locator('[data-feature-study]');
  const diagram=chapter.locator('figure svg');
  await chapter.scrollIntoViewIfNeeded();
  await expect(chapter).toHaveAttribute('data-in','');
  const rule=() => chapter.evaluate(e => getComputedStyle(e,'::before').animationName);
  await expect.poll(rule).toMatch(/chapter-rule/);
  await expect(chapter.getByRole('heading')).toHaveCSS('animation-name', /chapter-note/);
  await expect(diagram).toHaveCSS('animation-name','none');
  await expect(diagram).toHaveCSS('opacity','1');

  const band=page.locator('[aria-labelledby="observing-title"]');
  await band.scrollIntoViewIfNeeded();
  const frame=band.locator('[data-observing-frame]');
  const rail=frame.locator('span[aria-hidden=true]');
  const counter=band.locator('[data-observing-number]');
  const plateRect=await frame.boundingBox();
  for (const [tab, direction] of [['Planck','ahead'], ['ACT × SPT','ahead'], ['Planck','back'], ['DESI × eROSITA','back']]) {
    await band.getByRole('button',{name:tab}).press('Enter');
    await expect(frame).toHaveAttribute('data-direction', direction!);
    await expect(counter).toHaveCSS('animation-name', /counter-settle/);
    await expect(rail).toHaveCSS('animation-name', /register-before/);
    const image=frame.getByRole('img');
    await expect(image).toHaveAccessibleName(tab!);
    await expect(image).toHaveCSS('animation-name', 'none');
    await expect(image).toHaveCSS('transform', 'none');
    await expect(image).toHaveCSS('opacity', '1');
    expect((await frame.boundingBox())?.width).toBeCloseTo(plateRect!.width);
    expect((await frame.boundingBox())?.height).toBeCloseTo(plateRect!.height);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(rule).toBe('none');
  await expect(chapter.getByRole('heading')).toHaveCSS('animation-name','none');
  await expect(rail).toHaveCSS('animation-name','none');
  await expect(counter).toHaveCSS('animation-name','none');
  await band.getByRole('button',{name:'Planck'}).press('Enter');
  await expect(frame.getByRole('img')).toHaveAccessibleName('Planck');
  await expect(rail).toHaveCSS('animation-name','none');
  await expect(band.getByRole('button',{name:'Planck'})).toBeFocused();
});
