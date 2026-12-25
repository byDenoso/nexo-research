import {sources, isTopic} from './astro-week.ts';
import {fmtDate, pick, type Locale} from './i18n.ts';
import type {Result} from './schemas.ts';
import type {FamilyRow} from '../components/ResultsBrowser.tsx';
import {pathSlug, type Family} from './families.ts';
import {DATASETS} from './data.ts';
import type {ResultCardData} from '../components/ui.tsx';
import {familyHeading, familyQuestion, familyEntry, readResult, isNegative} from './editorial.ts';
import {CAMPAIGNS} from './campaigns.ts';
import type {Publication} from './schemas.ts';
import {keywords} from './search.ts';
import {MAIN_OF} from './main-questions.ts';

export function toResultCard(item: Result, locale: Locale): ResultCardData {
  return {
    slug: pathSlug(item, locale), title: pick(item.title, locale),
    excerpt: pick(item.result, locale), status: item.status, updated: fmtDate(item.updatedAt, locale)
  };
}


function baseRow(family: Family, locale: Locale): FamilyRow {
  const figures = family.records.flatMap(r => r.figure ? [r.figure] : []);
  const axis = figures[0]?.y;
  const values = figures.filter(f => f.y.label.en === axis?.label.en && f.y.unit === axis.unit)
    .flatMap(f => f.series.flatMap(s => s.points.map(p => p.y))).filter(Number.isFinite);
  const surveys = DATASETS.filter(([, pattern]) => family.records.some(item => pattern.test(item.question.en+' '+item.method.en+' '+item.result.en))).map(([name]) => name);
  return ({
    preview: axis && values.length > 0 ? {label: pick(axis.label, locale), unit: axis.unit, values} : null,
    slug: pathSlug(family, locale),
    familyKey: family.slugs.en,
    title: familyHeading(family, locale),
    technicalTitle: familyQuestion(family, locale),
    entrySlug: pathSlug(familyEntry(family), locale),
    finding: readResult(familyEntry(family), locale).finding,
    negative: family.records.some(r => isNegative(r.id)),
    description: family.records.length === 1 ? readResult(familyEntry(family), locale).why : pick(family.description, locale),
    recordCount: family.records.length,
    runs: family.records.map(r=>({id:r.id,slug:pathSlug(r,locale)})),
    updated: family.updatedAt,
    year: family.updatedAt.slice(0, 4),
    lines: family.lines,
    statuses: family.statuses,
    surveys,
    // Editorial title and description first, then every record in both languages; folded so the
    // query ignores case and accents.
    haystack: keywords([
      family.slugs.pt, family.slugs.en, ...surveys,
      familyHeading(family, 'pt'), familyHeading(family, 'en'),
      familyQuestion(family, 'pt'), familyQuestion(family, 'en'),
      readResult(familyEntry(family), 'pt').finding, readResult(familyEntry(family), 'en').finding,
      pick(family.title, 'pt'), pick(family.title, 'en'), pick(family.description, 'pt'), pick(family.description, 'en'), family.slug,
      ...family.records.flatMap(item => [item.slugs?.en, item.slugs?.pt, pick(item.question, 'pt'), pick(item.question, 'en'), pick(item.result, 'pt'), pick(item.result, 'en')])
    ].join(' '))
  });
}

// Perguntas relacionadas ficam sob a principal; a lista mostra quais foram reunidas.
export function toFamilyRows(families: Family[], locale: Locale): FamilyRow[] {
  const merged = new Map<string, Family[]>();
  for (const family of families) {
    const main = MAIN_OF[family.slugs.en];
    if (main) merged.set(main, [...(merged.get(main) ?? []), family]);
  }
  return families.filter(family => !MAIN_OF[family.slugs.en]).map(family => {
    const row = baseRow(family, locale), extra = merged.get(family.slugs.en) ?? [];
    if (!extra.length) return row;
    const rest = extra.map(item => baseRow(item, locale));
    const updated = [row, ...rest].map(r => r.updated).sort().at(-1)!;
    return {
      ...row,
      updated, year: updated.slice(0, 4),
      recordCount: row.recordCount + rest.reduce((n, r) => n + r.recordCount, 0),
      runs: [row,...rest].flatMap(r=>r.runs),
      lines: [...new Set([...row.lines, ...rest.flatMap(r => r.lines)])],
      statuses: [...new Set([...row.statuses, ...rest.flatMap(r => r.statuses)])],
      surveys: [...new Set([...row.surveys, ...rest.flatMap(r => r.surveys)])],
      negative: row.negative || rest.some(r => r.negative),
      haystack: keywords([row.haystack, ...rest.map(r => r.haystack)].join(' ')),
      related: rest.map(r => ({slug:r.slug, entrySlug:r.entrySlug, title:r.title, recordCount:r.recordCount, keywords:r.haystack}))
    };
  });
}

export function resources(papers: Publication[]) {
  return [
    ...CAMPAIGNS.map(c => ({
      path: '/campaigns/' + c.id,
      pt: pick(c.title,'pt'), en: pick(c.title,'en'),
      keywords: keywords([c.id, c.doi, c.id === 'tnos' ? 'MPC DECam' : '', ...(isTopic(c.id) ? sources[c.id].map(([name])=>name) : []), ...Object.values(c.title), ...Object.values(c.area),
        ...Object.values(c.summary), ...Object.values(c.reading), ...Object.values(c.question)].join(' '))
    })),
    ...papers.map(p => ({
      path: '/publications#' + p.id, pt: p.title, en: p.title,
      keywords: keywords([p.title, ...p.authors, p.venue, p.doi, p.arxiv, ...Object.values(p.abstract)].join(' '))
    }))
  ];
}
