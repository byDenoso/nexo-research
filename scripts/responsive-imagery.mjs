// Encode the published field at several pixel densities. Keep the entire frame and original files.
import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';
const dir = 'public/imagery/responsive';
await mkdir(dir, {recursive: true});
for (const name of ['desi-hero','desi-tile','m31-unwise','abell370-ls','planck-smica']) {
  const hero = name === 'desi-hero';
  for (const width of hero ? [960,1440,1800] : [400,800]) {
    await sharp('public/imagery/'+name+'.jpg').resize({width})
      .webp({quality: hero && width > 960 ? 86 : 77, effort:5}).toFile(dir+'/'+name+'-'+width+'.webp');
  }
}
