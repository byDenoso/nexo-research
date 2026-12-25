// Encode the published field at several pixel densities. Keep the entire frame and original files.
import sharp from 'sharp';
import {atlasFiles} from '../src/lib/atlas-images.ts';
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

for (const {src,name,widths} of atlasFiles) {
  for (const width of widths) {
    await sharp('public'+src).resize({width})
      .webp({quality:width>680?83:76, effort:5}).toFile(`${dir}/${name}-${width}.webp`);
  }
}

// Same DESI field, lightweight poster while the interactive view is loading on phones.
for (const theme of ['light','dark']) {
  await sharp('public/observatory/frame-'+theme+'-640.webp')
    .resize({width:512}).webp({quality:79,alphaQuality:65,effort:6})
    .toFile(dir+'/frame-'+theme+'-512.webp');
}

// The print plate maps each byte of the source texture through the same five
// colour stops as cmb-engine.ts. No interpolation between positions on the sky.
const texture=await sharp('public/observatory/cmb-smica-2048.png').extractChannel(0).raw().toBuffer({resolveWithObject:true});
const stops=[[.09,.16,.52],[.25,.45,1],[.95,.96,.98],[.96,.62,.27],[.70,.16,.12]];
const lut=Array.from({length:256},(_,byte)=>{
  const level=byte*4/255, n=Math.min(3,Math.floor(level));
  return stops[n].map((v,k)=>Math.round(255*(v+(stops[n+1][k]-v)*(level-n))));
});
const rgb=Buffer.alloc(texture.data.length*3);
texture.data.forEach((v,i)=>rgb.set(lut[v],i*3));
await sharp(rgb,{raw:{width:texture.info.width,height:texture.info.height,channels:3}})
  .png({palette:true,colours:256,dither:0}).toFile(dir+'/planck-print.png');
await sharp(dir+'/planck-print.png').resize(960).webp({quality:85}).toFile(dir+'/planck-preview.webp');
