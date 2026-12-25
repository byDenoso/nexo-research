// Builds the public manifest from the last validated Tower snapshot plus editorial approvals.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {z} from 'zod';
import {createHash} from 'node:crypto';
import {currentMethod, getDossier, getPublications, recordProvenance, lastDossierCorrection} from '../src/lib/data.ts';
import {getFamilies} from '../src/lib/families.ts';
import {familyHeading} from '../src/lib/editorial.ts';
import {toFamilyRows, resources} from '../src/lib/rows.ts';
import {week,weekTable,counts,fields,eclipsing,receipts} from '../src/lib/astro-week.ts';
import {cataloguePaths} from '../src/lib/catalogue-paths.ts';
import {buildManifest, siteBuildDay} from '../src/lib/build.ts';
import {approvals as approvalsSchema, dossiers as dossiersSchema, publications as publicationsSchema, projects as projectsSchema, towerPublic, publicTestSummaries} from '../src/lib/schemas.ts';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url));
const snapshotBytes = read('data/source/atlas-public.json');
const tower = towerPublic.parse(JSON.parse(snapshotBytes.toString('utf8')));
const approvals = approvalsSchema.parse(JSON.parse(read('data/curated/approvals.json').toString('utf8')));
const papers = publicationsSchema.parse(JSON.parse(read('data/curated/publications.json').toString('utf8')));
const projects = projectsSchema.parse(JSON.parse(read('data/curated/projects.json').toString('utf8')));

const paperIds = new Set(papers.map(paper => paper.id));
if (paperIds.size !== papers.length) throw new Error('Duplicate publication identifier');
for (const project of projects) {
  for (const id of project.publicationIds ?? []) {
    if (!paperIds.has(id)) throw new Error(`Project ${project.id} links to an unknown publication: ${id}`);
  }
}

const supplements = publicTestSummaries.parse(JSON.parse(read('data/curated/public-test-summaries.json').toString('utf8')));
const slugs = z.record(z.string().regex(/^T-[0-9a-f]{12}$/), z.strictObject({pt: z.string(), en: z.string()})).parse(JSON.parse(read('data/curated/slugs.json').toString('utf8')));
const manifest = buildManifest(tower, approvals, snapshotBytes, supplements, slugs);
const dossiers = dossiersSchema.parse(JSON.parse(read('data/curated/dossiers.json').toString('utf8')));
const known = new Set(manifest.results.map(item => item.id));
for (const entry of dossiers) if (!known.has(entry.id)) throw new Error(`dossier ${entry.id} matches no Tower test`);
if (new Set(dossiers.map(entry => entry.id)).size !== dossiers.length) throw new Error('duplicate dossier id');
mkdirSync(new URL('../data/generated/', import.meta.url), {recursive: true});
const catalogue = cataloguePaths(manifest.results);
for (const [file, data] of [['catalogue-redirects', catalogue.redirects], ['catalogue-translations', catalogue.translations]]) {
  writeFileSync(new URL(`../data/generated/${file}.json`, import.meta.url), JSON.stringify(data));
}
writeFileSync(new URL('../data/generated/manifest.json', import.meta.url), JSON.stringify(manifest));
writeFileSync(new URL('../data/generated/site-build.json', import.meta.url), JSON.stringify({date: siteBuildDay()}));
writeFileSync(new URL('../public/public-test-summaries.json', import.meta.url), JSON.stringify(supplements, null, 2) + '\n');
// Public data only. The source snapshot stays untouched. Corrections accompany each export.
mkdirSync(new URL('../public/records/', import.meta.url), {recursive: true});
const records = manifest.results.map(item => {
  const dossier = getDossier(item.id);
  const {code, bundle, analysisDate, artifacts, reference} = recordProvenance(item);
  const record = {...item, method: currentMethod(item), dossier: dossier ?? null};
  const file = '/records/' + item.id + '.json';
  const content = JSON.stringify(record, null, 2) + '\n';
  writeFileSync(new URL('../public' + file, import.meta.url), content);
  return {
    id: item.id, file, sha256: createHash('sha256').update(content).digest('hex'),
    pt: '/pt/results/' + item.slugs.pt, en: '/en/results/' + item.slugs.en,
    updated: item.updatedAt, analysisDate: analysisDate ?? null, corrected: lastDossierCorrection(dossier) ?? null,
    sourceDate: item.publicSource?.sourceDate ?? null, reference: reference?.url ?? null,
    code: code.map(c=>c.url), bundle: bundle?.url ?? null, artifacts: artifacts.map(a=>a.url)
  };
});
writeFileSync(new URL('../public/records/index.json', import.meta.url), JSON.stringify({records}, null, 2) + '\n');

// This edition has independent samples. Leave totals and subsets labelled,
// and generate the spreadsheet from the same data that drive the charts.
const {tnos,quadruples,giants,compactRed}=week;
const rows=[
  ['tnos','cfht','fields_planned',tnos.plannedFields,'fields'],
  ['tnos','cfht','fields_searched',fields,'fields'],
  ['tnos','cfht','selected',counts.tnos,'candidates'],
  ...tnos.stages.flatMap(({fields,selected},i)=>[
    ['tnos','cfht_stage_'+(i+1),'fields_searched',fields,'fields'],
    ['tnos','cfht_stage_'+(i+1),'selected',selected,'candidates']
  ]),
  ['tnos','mpc','received_for_processing',receipts,'submissions'],
  ['tnos','mpc_cfht','included_in_selection',tnos.mpc.cfht,'submissions'],
  ['tnos','mpc_decam','received_for_processing',tnos.mpc.decam,'submissions'],
  ['tnos','mpc_decam','known_object',tnos.mpc.matchedToKnownObject,'objects'],
  ['quadruples','all','selected',counts.quadruples,'candidates'],
  ['quadruples','two_eclipse_signals','selected',eclipsing,'candidates'],
  ['quadruples','two_eclipse_signals','second_signal_in_another_survey',quadruples.secondSignalInAnotherSurvey,'candidates'],
  ...Object.entries(quadruples.twoEclipsingPairs).map(([region,n])=>['quadruples',region,'two_eclipse_signals',n,'candidates']),
  ['quadruples','wide_pairs','selected',quadruples.widePairs,'candidates'],
  ['quadruples','all','estimated_chance_alignments',quadruples.approximateChanceAlignments,'candidates'],
  ...Object.entries(giants).filter(([,g])=>typeof g==='object').flatMap(([sample,g])=>[
    ['dusty-giants',sample,'sample_size',g.sample,'stars'],
    ['dusty-giants',sample,'dust_signature',g.dust,'stars']
  ]),
  ['compact-red','firstSample','cluster_fields',compactRed.firstSample.clusterFields,'fields'],
  ...['firstSample','additionalSky'].flatMap(sample=>[
    ['compact-red',sample,'area',compactRed[sample].squareArcmin,'arcmin2'],
    ['compact-red',sample,'selected',compactRed[sample].candidates,'sources'],
    ['compact-red',sample,'highest_model_mean_contaminants',compactRed[sample].upperModelMean,'sources']
  ])
];
const csv=['as_of,campaign,sample,measurement,value,unit', ...rows.map(row=>[week.period.through,...row].join(','))];
writeFileSync(new URL('../public'+weekTable,import.meta.url),csv.join('\r\n')+'\r\n');

// The menu loads this chunk on demand. It shares the catalogue's bilingual terms and builds offline.
const families = getFamilies(manifest.results);
const words = new Map(toFamilyRows(families,'pt').map(r => [r.familyKey, r.haystack]));
const discovery = {
  resources: resources(getPublications()),
  questions: families.filter(f => words.has(f.slugs.en)).map(f => ({
    slugs: f.slugs, pt: familyHeading(f,'pt'), en: familyHeading(f,'en'), keywords: words.get(f.slugs.en)
  })),
  runs: manifest.results.map(r => ({id: r.id, slugs: r.slugs}))
};
writeFileSync(new URL('../data/generated/discovery.json',import.meta.url),JSON.stringify(discovery));
console.log(`manifest: ${manifest.results.length} results, ${manifest.results.filter(item => item.figure).length} with figure, ${approvals.length} approvals, ${dossiers.length} dossiers`);
