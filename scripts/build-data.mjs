// Builds the public manifest from the last validated Tower snapshot plus editorial approvals.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {z} from 'zod';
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
console.log(`manifest: ${manifest.results.length} results, ${manifest.results.filter(item => item.figure).length} with figure, ${approvals.length} approvals, ${dossiers.length} dossiers`);
