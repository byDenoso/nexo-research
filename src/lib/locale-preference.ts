import type {Locale} from './i18n';

export const localeCookie = 'nexo_locale';

// A specific language range overrides a wildcard. Equal weights follow the visitor's order.
export function negotiateLocale(header: string | null): Locale {
  const choices = new Map<string, {weight: number; order: number}>();
  for (const [order, entry] of (header ?? '').split(',').entries()) {
    const match = /^\s*(en|pt|\*)(?:-[a-z0-9]{1,8})*\s*(?:;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?\s*$/i.exec(entry);
    if (!match) continue;
    const language = match[1]!.toLowerCase();
    const weight = Number(match[2] ?? 1);
    if (weight > (choices.get(language)?.weight ?? -1)) choices.set(language, {weight, order});
  }
  const fallback = choices.get('*') ?? {weight: -1, order: Infinity};
  const en = choices.get('en') ?? fallback;
  const pt = choices.get('pt') ?? fallback;
  if (pt.weight === 0 && en.weight !== 0) return 'en';
  if (en.weight <= 0) return 'pt';
  return en.weight > pt.weight || (en.weight === pt.weight && en.order < pt.order) ? 'en' : 'pt';
}
