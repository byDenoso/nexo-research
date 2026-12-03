// Builds the public manifest from the last validated Tower snapshot plus editorial approvals.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {z} from 'zod';
import {cataloguePaths} from '../src/lib/catalogue-paths.ts';
import {buildManifest, idOf, siteBuildDay} from '../src/lib/build.ts';
import {isPublicResult, publicLines} from '../src/lib/public-catalogue.ts';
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
const full = buildManifest(tower, approvals, snapshotBytes, supplements, slugs);
const dossiers = dossiersSchema.parse(JSON.parse(read('data/curated/dossiers.json').toString('utf8')));
const known = new Set(full.results.map(item => item.id));
for (const entry of dossiers) if (!known.has(entry.id)) throw new Error(`dossier ${entry.id} matches no Tower test`);
if (new Set(dossiers.map(entry => entry.id)).size !== dossiers.length) throw new Error('duplicate dossier id');
const results = full.results.filter(item => isPublicResult(item.id, item.question.en))
  .map(item => ({...item, lines: publicLines(item)}));
const visibleQuestions = new Set(results.map(item => item.question.en));
const publicTower = {
  ...tower,
  tests: tower.tests.filter(item => visibleQuestions.has(item.question.en)),
  visuals: tower.visuals.filter(item => visibleQuestions.has(item.subject.question.en)),
};
const manifest = {...full, catalogue: {...full.catalogue, tests: results.length, supplements: results.filter(item => item.publicSource).length, latestUpdate: results[0]?.updatedAt ?? ''}, results};
mkdirSync(new URL('../data/generated/', import.meta.url), {recursive: true});
const catalogue = cataloguePaths(manifest.results);
for (const [file, data] of [['catalogue-redirects', catalogue.redirects], ['catalogue-translations', catalogue.translations]]) {
  writeFileSync(new URL(`../data/generated/${file}.json`, import.meta.url), JSON.stringify(data));
}
writeFileSync(new URL('../data/generated/manifest.json', import.meta.url), JSON.stringify(manifest));
writeFileSync(new URL('../data/generated/site-build.json', import.meta.url), JSON.stringify({date: siteBuildDay()}));
writeFileSync(new URL('../public/public-test-summaries.json', import.meta.url), JSON.stringify(supplements.filter(item => isPublicResult(idOf(item.question), item.question.en)), null, 2) + '\n');
writeFileSync(new URL('../public/atlas-public.json', import.meta.url), JSON.stringify(publicTower) + '\n');
console.log(`manifest: ${manifest.results.length} results, ${manifest.results.filter(item => item.figure).length} with figure, ${approvals.length} approvals, ${dossiers.length} dossiers`);
