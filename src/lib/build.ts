import {createHash} from 'node:crypto';
import {classify} from './classify.ts';
import {manifest as manifestSchema, type Manifest} from './schemas.ts';
import type {z} from 'zod';
import type {approval as approvalSchema, towerPublic, publicTestSummary} from './schemas.ts';

type Tower = z.infer<typeof towerPublic>;
type Supplement = z.infer<typeof publicTestSummary>;
type Approval = z.infer<typeof approvalSchema>;

export const idOf = (question: {en: string}): string => `T-${createHash('sha256').update(question.en).digest('hex').slice(0, 12)}`;

// Freeze the publication day once per build in NEXO's local calendar.
// Its lifecycle is separate from the scientific manifest and provenance.
export function siteBuildDay(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const value = (type: string) => parts.find(part => part.type === type)!.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}
const shorten = (text: string): string => (text.length > 130 ? `${text.slice(0, text.lastIndexOf(' ', 127))}…` : text);

/**
 * Builds the public manifest. The only way a result leaves CANDIDATE is an approval record.
 */
export function buildManifest(tower: Tower, approvals: Approval[], snapshotBytes: Uint8Array, supplements: Supplement[] = [], slugs: Record<string, {pt: string; en: string}> = {}): Manifest {
  const readable = (text: string) => text.normalize('NFKD').replace(/Ω/g, 'omega').replace(/α/g, 'alpha')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const pathOf = (id: string, question: {'pt-BR': string; en: string}) => {
    const names = slugs[id] ?? {pt: readable(question['pt-BR']), en: readable(question.en)};
    return {slug: names.en, slugs: names};
  };
  const byId = new Map(approvals.map(entry => [entry.id, entry]));
  if (byId.size !== approvals.length) throw new Error('duplicate approval id');
  // A single public test can have several independent measurements. Retain the
  // established primary figure for consumers of the original manifest contract.
  const figures = new Map<string, Tower['visuals']>();
  const figureIds = new Set<string>();
  for (const visual of tower.visuals) {
    if (figureIds.has(visual.id)) throw new Error('duplicate visual ' + visual.id);
    figureIds.add(visual.id);
    const key = visual.subject.question.en;
    figures.set(key, [...(figures.get(key) ?? []), visual]);
  }
  const seen = new Set<string>();

  const results: Manifest['results'] = tower.tests.map(test => {
    const id = idOf(test.question);
    if (seen.has(id)) throw new Error(`duplicate test id ${id}`);
    seen.add(id);
    const found = byId.get(id);
    const charts = (figures.get(test.question.en) ?? []).map(visual => ({
      id: visual.id, caption: visual.caption, limitations: visual.limitations,
      x: visual.plot.x, y: visual.plot.y, series: visual.plot.series,
      source: visual.sources[0] ?? {label: {'pt-BR': 'Fonte pública', en: 'Public source'}, url:'https://nexoresearch.org/'}
    }));
    figures.delete(test.question.en);
    const primary = charts.pop();
    const {id: _id, status, lines, ...rest} = found ?? ({} as Partial<Approval>);
    return {
      id, ...pathOf(id, test.question),
      title: {'pt-BR': shorten(test.question['pt-BR']), en: shorten(test.question.en)},
      question: test.question, answer: test.answers, method: test.method, result: test.result,
      publishedAt: test.published_at, updatedAt: test.updated_at,
      status: status ?? 'CANDIDATE', statusSource: found ? 'approval' : 'default',
      lines: lines ?? classify(`${test.question.en} ${test.method.en} ${test.result.en}`),
      ...(found ? {approval: rest} : {}),
      ...(primary ? {figure: primary} : {}),
      ...(charts.length ? {additionalFigures: charts} : {})
    };
  });
  if (figures.size) throw new Error('unmatched visual ' + figures.values().next().value?.[0]?.id);
  const latestTower = results.reduce((max, item) => (item.updatedAt > max ? item.updatedAt : max), '');
  // Supplements remain CANDIDATE; an approval targeting one cannot alter that contractual boundary.
  for (const entry of approvals) if (!seen.has(entry.id)) throw new Error(`approval ${entry.id} matches no Tower test`);
  for (const entry of supplements) {
    const id = idOf(entry.question);
    if (seen.has(id)) throw new Error(`duplicate test id ${id}`);
    seen.add(id);
    results.push({id, ...pathOf(id, entry.question), title: entry.question, question: entry.question,
      answer: entry.answer, method: entry.method, result: entry.result, publishedAt: null,
      updatedAt: entry.updatedAt, lines: entry.lines, status: 'CANDIDATE', statusSource: 'default', publicSource: entry.provenance});
  }
  results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
  for (const id of Object.keys(slugs)) if (!seen.has(id)) throw new Error(`slug for ${id} matches no record`);
  const paths = new Map<string, string>();
  for (const item of results) {
    for (const value of [item.slugs.pt, item.slugs.en]) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || /[0-9a-f]{10,}/.test(value)) throw new Error(`slug ${value} is not a readable slug`);
      if (paths.has(value) && paths.get(value) !== item.id) throw new Error(`slug ${value} is used twice`);
      paths.set(value, item.id);
    }
  }

  return manifestSchema.parse({
    contract: 'NEXO_RESEARCH_MANIFEST_V1',
    generatedFrom: {contract: tower.contract, tests: tower.tests.length, visuals: tower.visuals.length, snapshotSha256: createHash('sha256').update(snapshotBytes).digest('hex'), latestUpdate: latestTower},
    catalogue: {tests: results.length, supplements: supplements.length, latestUpdate: results[0]?.updatedAt ?? ''},
    results
  });
}
