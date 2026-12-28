import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {dossiers as dossiersSchema, manifest as manifestSchema, projects as projectsSchema, publications as publicationsSchema, type Dossier, type Manifest, type Project, type Publication, type Result} from './schemas.ts';
import {z} from 'zod';

const dataRoot = join(process.cwd(), 'data');
const json = (path: string): unknown => JSON.parse(readFileSync(join(dataRoot, path), 'utf8'));

let cached: Manifest | undefined;
export function getManifest(): Manifest {
  cached ??= manifestSchema.parse(json('generated/manifest.json'));
  return cached;
}
export const getResults = (): Result[] => getManifest().results;
export const getBuildDate = (): string => z.object({date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)}).parse(json('generated/site-build.json')).date;
export const getResult = (slug: string): Result | undefined => getResults().find(item => item.slugs.pt === slug || item.slugs.en === slug);
export const getProjects = (): Project[] => projectsSchema.parse(json('curated/projects.json'));
export const getPublications = (): Publication[] => publicationsSchema.parse(json('curated/publications.json'))
  .filter(paper => paper.doi && (paper.state === 'PREPRINT' || paper.state === 'PUBLISHED'))
  .sort((a, b) => b.date.localeCompare(a.date));

let dossierCache: Map<string, Dossier> | undefined;
export function getDossier(id: string): Dossier | undefined {
  dossierCache ??= new Map(dossiersSchema.parse(json('curated/dossiers.json')).map(entry => [entry.id, entry]));
  return dossierCache.get(id);
}

// Derive every current description from the same dated correction, leaving source records intact.
export function currentMethod(item: Result) {
  return getDossier(item.id)?.method ?? item.method;
}

export function lastDossierCorrection(dossier: Dossier | undefined): string | undefined {
  return dossier?.corrections?.map(entry => entry.date).sort().at(-1);
}

// An input reference is distinct from a package. A source date is not a run date.
const packageIds = new Set(['T-6b4cb4922cd0','T-f468ceab845d']);
export function recordProvenance(item: Result) {
  const dossier = getDossier(item.id);
  const linked = item.publicSource?.source;
  const bundle = packageIds.has(item.id) ? linked : undefined;
  const code = [...(dossier?.code ?? []), ...(item.approval?.code ?? [])];
  return {
    code, bundle, reference: bundle ? undefined : linked,
    analysisDate: dossier?.analysisDate,
    artifacts: dossier?.artefacts ?? []
  };
}

// Date of the last editorial revision of each static route, maintained by hand in pages.json.
const pageDates = z.record(z.string(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/));
export const getPageDates = (): Record<string, string> => pageDates.parse(json('curated/pages.json'));

const profile = z.object({
  name: z.string(), affiliation: z.string(),
  orcid: z.string().regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/).nullable(),
  email: z.string().email().nullable(),
  profileUrl: z.string().url().nullable(),
  repositories: z.array(z.object({label: z.string(), url: z.string().url(), description: z.object({'pt-BR': z.string(), en: z.string()}).optional()}))
});
export const getProfile = () => profile.parse(json('curated/profile.json'));

const update = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kind: z.enum(['catalogue', 'campaigns', 'software', 'site']),
  title: z.object({'pt-BR': z.string(), en: z.string()}),
  body: z.object({'pt-BR': z.string(), en: z.string()}),
  url: z.string().url().optional()
});
export type Update = z.infer<typeof update>;
// Dated log shown on the updates page and in the feed. The entry for the catalogue snapshot is
// derived from the manifest, so it cannot drift from the data in use.
export function getUpdates(): Update[] {
  const curated = z.array(update).parse(json('curated/updates.json'));
  const {generatedFrom: source, catalogue} = getManifest();
  const snapshot: Update = {
    date: source.latestUpdate.slice(0, 10), kind: 'catalogue',
    title: {'pt-BR': 'Versão do catálogo público', en: 'Public catalogue release'},
    body: {'pt-BR': `O catálogo reúne ${source.tests} registros de testes. A data corresponde ao registro mais recente.`, en: `The catalogue holds ${source.tests} test records. The date corresponds to the most recent record.`}
  };
  // One derived entry per date on which summaries were added, unless a written entry already
  // describes that date.
  const written = new Set(curated.filter(entry => entry.kind === 'catalogue').map(entry => entry.date));
  const added = new Map<string, number>();
  for (const item of getResults()) if (item.publicSource) added.set(item.updatedAt.slice(0, 10), (added.get(item.updatedAt.slice(0, 10)) ?? 0) + 1);
  const supplements: Update[] = catalogue.supplements ? [...added].filter(([date]) => !written.has(date)).map(([date, count]) => ({
    date, kind: 'catalogue',
    title: {'pt-BR': 'Resumos de fontes públicas adicionados', en: 'Public-source summaries added'},
    body: {'pt-BR': `${count} resumos de fontes públicas foram acrescentados ao catálogo, com o estado científico de cada registro.`, en: `${count} summaries from public sources were added to the catalogue, with each record’s scientific status.`}
  })) : [];
  return [...curated, snapshot, ...supplements].sort((a, b) => b.date.localeCompare(a.date));
}

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nexoresearch.org';

export const DATASETS: ReadonlyArray<[string, RegExp]> = [
  ['DESI', /DESI/i], ['DESI DR2 BAO', /DESI[ -]?DR2/i], ['DESI DR1', /DESI[ -]?DR1/i], ['DES-SN5YR', /DES-SN5YR/i], ['Union3', /Union3/i], ['Pantheon+', /Pantheon/i],
  ['eROSITA', /\b(?:eROSITA|eRASS1)\b/i], ['ACT', /\bACT\b/i], ['SPT', /\bSPT\b/i],
  ['Planck', /Planck/i], ['SH0ES', /SH0ES/i], ['TRGB', /TRGB/i], ['JWST', /JWST/i], ['Euclid', /Euclid/i], ['Gaia', /Gaia/i]
];
export function datasetMentions(results: Result[]): Array<{name: string; count: number}> {
  return DATASETS.map(([name, pattern]) => ({name, count: results.filter(item => pattern.test(`${item.question.en} ${item.method.en} ${item.result.en}`)).length}))
    .filter(entry => entry.count > 0).sort((a, b) => b.count - a.count);
}

export function monthlyActivity(results: Result[]): Array<{month: string; count: number}> {
  const bins = new Map<string, number>();
  for (const item of results) {
    const month = item.updatedAt.slice(0, 7);
    bins.set(month, (bins.get(month) ?? 0) + 1);
  }
  return [...bins.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({month, count}));
}

const bibEscape = (text: string) => text.replace(/[{}\\]/g, '').replaceAll('∼', '$\\sim$');
export function toBibtex(pub: Publication): string {
  const key = `${pub.authors[0]?.split(' ').at(-1)?.toLowerCase().replace(/[^a-z]/g, '') ?? 'nexo'}${pub.date.slice(0, 4)}${pub.id.replace(/[^a-z0-9]/g, '').slice(0, 8)}`;
  const fields: Array<[string, string | undefined]> = [
    ['title', `{${bibEscape(pub.title)}}`], ['author', bibEscape(pub.authors.join(' and '))], ['year', pub.date.slice(0, 4)],
    ['note', pub.state === 'PREPRINT' ? 'Preprint' : undefined],
    [pub.state === 'UNDER_REVIEW' ? 'note' : 'journal', pub.venue ? bibEscape(pub.state === 'UNDER_REVIEW' ? 'Under editorial review at ' + pub.venue : pub.venue) : undefined], ['doi', pub.doi], ['eprint', pub.arxiv], ['archivePrefix', pub.arxiv ? 'arXiv' : undefined]
  ];
  const body = fields.filter((entry): entry is [string, string] => Boolean(entry[1])).map(([name, value]) => `  ${name} = ${name === 'title' ? value : `{${value}}`}`).join(',\n');
  return `@${pub.state === 'PUBLISHED' || pub.state === 'ACCEPTED' ? 'article' : 'unpublished'}{${key},\n${body}\n}`;
}
