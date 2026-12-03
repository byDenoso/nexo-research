// Check deployable pages and public downloads. Build machinery is allowed to name its inputs.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const withdrawnPantheonAssets = ['pantheon-positions.csv', 'images/pantheon-sky.svg', 'images/pantheon-volume.jpg'];

export function verifyPublicCopy(text) {
  // N2 is also the astronomical name of the [N II]/Hα metallicity diagnostic.
  const scientific = text.replace(/calibra(?:ção|tion) N2\b|\bN2 calibration\b/g, '');
  return [
    ['internal vocabulary', /\b(?:Hedron|Lumia?|Polaris|Vesper|Tower)\b/i],
    ['internal evidence level', /\bN[0-8]\b/],
    ['local path', /(?:\b[A-Z]:[\\/]+|\/(?:Users|home|workspace|mnt\/data|tmp)\/)[\w.~%-]+/i],
    ['internal research board', /nexo-atlas-investigacao\.bydenoso\.chatgpt\.site/i],
    ['private resource', /(?:docs\.google\.com\/(?:spreadsheets|document)\/d|drive\.google\.com\/(?:file\/d|drive\/folders))\//i],
    ['withdrawn Pantheon+ visualization', /\bpantheon-(?:positions\.csv|sky\.svg|volume\.jpg)\b/i],
    ['withdrawn Pantheon+ table reference', /1cb0fc37|Pantheon(?:\+|%2b)SH0ES\.dat/i],
  ].filter(([,rule]) => rule.test(scientific)).map(([name]) => name);
}

function* files(root) {
  for (const entry of readdirSync(root, {withFileTypes:true})) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else if (entry.name.endsWith('.xml.body')) yield path;
    else if (/\.(?:html|json|txt|csv|xml|rsc)$/i.test(path)) yield path;
  }
}

if (process.argv[1]?.endsWith('check-public-copy.mjs')) {
  for (const file of withdrawnPantheonAssets) {
    if (existsSync(join('public', file))) throw new Error(file + ' is a withdrawn Pantheon+ asset.');
  }
  const app = '.next/server/app';
  if (!existsSync(app)) throw new Error('Build the site before checking its public copy.');
  let count = 0;
  for (const file of [...files('public'), ...files(app)].filter(f => !f.endsWith('.meta') && !f.includes('.nft.json'))) {
    const hits = verifyPublicCopy(readFileSync(file, 'utf8'));
    if (hits.length) throw new Error(file + ' contains ' + hits.join(', '));
    count++;
  }
  console.log('Public copy checked in ' + count + ' files.');
}
