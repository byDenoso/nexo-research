import type {Locale} from './i18n.ts';
import type {Result} from './schemas.ts';

// Preserve reported priors verbatim. Never infer a parameter from the URL.
export function runLabel(item: Result, locale: Locale) {
  const q = item.question[locale==='pt'?'pt-BR':'en'];
  const observations = [...new Set(q.match(/DES-SN5YR|Pantheon\+|Union3|DESI DR[12]|eROSITA|Planck|ACT DR6|SPT-3G/gi) ?? [])];
  const prior = q.match(/Ω[_ₘmM]*\s*=\s*[\d.,]+(?:\s*±\s*[\d.,]*\d)?/u)?.[0].replace(/[,.]$/,'');
  return [observations.join(' × '),prior].filter(Boolean).join(' · ');
}
