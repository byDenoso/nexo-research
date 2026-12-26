import {getResults} from './data.ts';
import {readResult} from './editorial.ts';
import {scientificText} from './format.ts';
import {pathSlug} from './families.ts';
import {fmtDate, pick, type Locale} from './i18n.ts';
import {runLabel} from './run-label.ts';

export function recordStream(locale:Locale){
  return [...getResults()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).map(item=>({
    slug:pathSlug(item,locale),
    date:fmtDate(item.updatedAt,locale),
    iso:item.updatedAt,
    title:scientificText(pick(item.title,locale),locale),
    context:runLabel(item,locale),
    text:scientificText(readResult(item,locale).finding,locale)
  }));
}
export type StreamEntry=ReturnType<typeof recordStream>[number];
