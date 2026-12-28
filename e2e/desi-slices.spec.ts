import {expect, test} from '@playwright/test';

test.use({
  reducedMotion: 'reduce',
  launchOptions: {args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']},
});

for (const locale of ['pt','en'] as const) {
  test(`${locale}: distance shortcuts filter the projection and retain manual control`, async ({page, isMobile}) => {
    const pt = locale === 'pt';
    await page.goto('/' + locale + '/observatorio#estruturas');
    await expect(page.locator('html')).toHaveAttribute('data-lab-motion','');
    const map = page.locator('.desi-observatory');
    const filters = map.getByRole('group', {name: pt ? 'Faixas de distância' : 'Distance ranges'});
    const buttons = filters.getByRole('button');
    const counts = map.locator('.desi-layers output');
    await expect(buttons.first()).toBeDisabled();
    await map.getByRole('button', {name: pt ? 'Explorar em 2D' : 'Explore in 2D'}).click();
    await expect(map).toHaveAttribute('data-mode','plane',{timeout:15_000});
    // Inclusive counts from the two source catalogues in the initial frame.
    for (const [i, galaxies, clusters] of [[1,17792,394],[2,45485,309],[3,80357,245],[0,143633,941]] as const) {
      await buttons.nth(i).click();
      await expect(buttons.nth(i)).toHaveAttribute('aria-pressed','true');
      await expect(counts.first()).toHaveAttribute('data-count',String(galaxies));
      await expect(counts.last()).toHaveAttribute('data-count',String(clusters));
    }
    await map.getByRole('checkbox',{name:'DESI DR1'}).uncheck();
    await buttons.nth(1).press('Enter');
    await expect(counts).toHaveText(['0','394']);
    await expect(map.getByText(/418–817 Mpc/)).toBeVisible();
    const max = map.getByRole('slider').last();
    await expect(max).toHaveValue('0.2');
    await max.press('ArrowRight');
    await expect(filters.getByRole('button',{pressed:true})).toHaveCount(0);
    await max.press('ArrowLeft');
    await expect(buttons.nth(1)).toHaveAttribute('aria-pressed','true');
    if (isMobile) await page.setViewportSize({width:640,height:360});
    await map.getByRole('button',{name:pt?'Tela cheia':'Fullscreen',exact:true}).click();
    const exit = map.getByRole('button',{name:pt?'Sair da tela cheia':'Exit fullscreen'});
    await expect(exit).toBeInViewport();
    await buttons.last().click();
    await expect(counts).toHaveText(['0','245']);
    expect(await map.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await exit.click();
    if (pt) {
      await map.getByRole('button',{name:'Ativar 3D'}).click();
      await expect(map.locator('.desi-stage')).toHaveAttribute('data-backend','webgl2',{timeout:15_000});
      await expect(counts).toHaveText(['0','245']);
      await buttons.nth(2).click();
      await expect(counts).toHaveText(['0','309']);
      await expect(map.locator('.desi-stage')).not.toHaveAttribute('data-running','true');
    }
  });
}
