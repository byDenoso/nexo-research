// Render the preview from the same public record, with local fonts and no live network calls.
import {mkdirSync, readFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {createElement as el} from 'react';
import {ImageResponse} from 'next/og.js';
import sharp from 'sharp';
import {getResults} from '../src/lib/data.ts';
import {readResult,familyHeading,familyEntry} from '../src/lib/editorial.ts';
import {getFamilies,pathSlug} from '../src/lib/families.ts';
import {sensitivityPoints} from '../src/lib/sensitivity.ts';
import {CAMPAIGNS} from '../src/lib/campaigns.ts';
import {LOCALES,pick} from '../src/lib/i18n.ts';
import {BRAND_NAME} from '../src/lib/brand.ts';

const navy='#0a1937', blue='#0033a0';
const fonts = ['latin','greek'].map(subset=>({
  name:subset, weight:600,
  data:readFileSync('node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-'+subset+'-600-normal.woff')
}));
const mark='data:image/svg+xml;base64,'+readFileSync('public/brand/lente-n.svg').toString('base64');
const box=(style,...children)=>el('div',{style:{display:'flex',...style}},...children);
const clean=s=>s.replace(/[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]{2,}/gu,exp=>'^('+exp.normalize('NFKC')+')').replaceAll('ℓ','l').replaceAll('≈','~').replaceAll('−','-').replaceAll('⁻','-').replaceAll('⁶','6').replaceAll('₈','8').replaceAll('₀','0');
const compact=(s,max)=>{
  if (s.length<=max) return s;
  const excerpt=s.slice(0,max);
  const end=excerpt.lastIndexOf('. ');
  return end>=52 ? excerpt.slice(0,end+1) : excerpt.replace(/\s+\S*$/,'')+'…';
};
async function card(path,kind,heading,reading,source,point,pt,study) {
  const question=clean(compact(heading,116));
  const n=new Intl.NumberFormat(pt?'pt-BR':'en');
  const finding=clean(compact(reading,185));
  const photo=study && 'data:image/png;base64,'+(await sharp('public'+study.image)
    .resize(348,180,{fit:study.image.endsWith('.svg')?'contain':'cover',background:'#071528'}).png().toBuffer()).toString('base64');
  const scene=box({width:'100%',height:'100%',background:'#f9fafb',color:navy,fontFamily:'latin, greek',fontWeight:600,
    padding:'38px 64px',borderTop:'12px solid '+blue,flexDirection:'column',justifyContent:'space-between'},
    box({alignItems:'center',justifyContent:'space-between'},
      el('img',{src:mark,width:254,height:80}),box({fontSize:23,letterSpacing:3,color:blue},kind)),
    box({fontSize:question.length>82?49:58,lineHeight:1.09,letterSpacing:-1.8},question),
    study ? box({alignItems:'center',gap:30},
      el('img',{src:photo,width:348,height:180}),
      box({fontSize:26,lineHeight:1.24,color:blue,width:694},compact(finding,178))
    ) : point ? box({flexDirection:'column'},
      box({alignItems:'center',gap:36,color:blue},box({fontSize:86,letterSpacing:-3},n.format(point.value)+'%'),
        box({flexDirection:'column',fontSize:29},box({},pt?'Maior redução do ganho de ajuste':'Largest reduction in fit improvement'),
          box({color:navy},point.compilation+' · '+(pt?'sem':'without')+' z = '+n.format(point.zLow)+'–'+n.format(point.zHigh)))),
      box({height:14,background:'#d8e1f2',marginTop:8},box({width:point.value+'%',height:14,background:blue}))
    ) : box({borderLeft:'6px solid '+blue,paddingLeft:24,fontSize:finding.length>145?30:34,lineHeight:1.25,color:blue},finding),
    box({borderTop:'2px solid #cbd6e9',paddingTop:17,color:'#344767',fontSize:22,justifyContent:'space-between'},
      box({},BRAND_NAME),box({},source))
  );
  const png=await new ImageResponse(scene,{width:1200,height:630,fonts}).arrayBuffer();
  const file='public/share/'+path+'.jpg';
  mkdirSync(dirname(file),{recursive:true});
  await sharp(Buffer.from(png)).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toFile(file);
}
const data=getResults(),families=getFamilies(data);
for (const locale of LOCALES) {
  const pt=locale==='pt';
  for (const [item,family] of [...data.map(r=>[r]),...families.map(f=>[familyEntry(f),f])]) {
    const route=locale+'/results/'+(family?'families/':'')+pathSlug(family??item,locale);
    const story=readResult(item,locale);
    const source=(item.publicSource ? 'NEXO' : 'ATLAS')+' · '+item.id;
    await card(route, family ? (pt?'ANÁLISE SELECIONADA':'SELECTED ANALYSIS') : (pt?'RESULTADO':'RESULT'),
      family ? familyHeading(family,locale) : story.question,story.finding,source,sensitivityPoints([item],locale)[0],pt);
  }
  for (const study of CAMPAIGNS) {
    await card(locale+'/campaigns/'+study.id,pt?'CAMPANHA':'CAMPAIGN',pick(study.question,locale),
      pick(study.reading,locale),pick(study.caption,locale).split('. ').slice(1).join('. ').replace(/\.$/,'')+' · '+(study.doi ? 'DOI '+study.doi : 'nexoresearch.org'),null,pt,study);
  }
}
console.log('Social previews:',(data.length+families.length+CAMPAIGNS.length)*LOCALES.length);
