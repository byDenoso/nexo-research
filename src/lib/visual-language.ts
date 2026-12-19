import type {Locale} from './i18n';

// Explain quantities without changing values, signs, units or model names.
// The original technical notation remains in the detailed analysis/source.
export function visualText(text: string, locale: Locale): string {
  const pt = locale === 'pt';
  const names: [RegExp,string,string][] = [
    [/Δχ(?:²|\^2|2)/gu,'diferença no ajuste','fit difference'],
    [/χ(?:²|\^2|2)/gu,'desvio do ajuste','fit deviation'],
    [/Ωₘh²|Ω_m\s*h\^?2|Ωm\s*h²/gu,'densidade física da matéria','physical matter density'],
    [/Ωₘ|Ω_m|Ωm/gu,'fração de matéria','matter fraction'],
    [/tensão de H₀/giu,'divergência nas medidas da expansão atual','disagreement between measurements of expansion today'],
    [/the H₀ tension/giu,'divergência nas medidas da expansão atual','Disagreement between measurements of expansion today'],
    [/H₀|\bH0\b/gu,'ritmo de expansão atual','expansion rate today'],
    [/H\(z\)/gu,'taxa de expansão','expansion rate'],
    [/w₀[–−-]?wₐ|\bw0[–−-]?wa\b/gu,'energia escura variável','evolving dark energy'],
    [/w₀|\bw0\b/gu,'pressão/densidade da energia escura hoje','dark energy pressure/density today'],
    [/wₐ|\bwa\b/gu,'variação da energia escura','dark energy evolution'],
    [/\bfσ₈|\bfsigma8/gu,'crescimento ponderado pela amplitude das estruturas','growth weighted by structure amplitude'],
    [/\bdo alto\s+ℓ/giu,'das pequenas escalas angulares','of small angular scales'],
    [/\bdo baixo\s+ℓ/giu,'das grandes escalas angulares','of large angular scales'],
    [/alto\s+ℓ/giu,'pequenas escalas angulares','small angular scales'],
    [/baixo\s+ℓ/giu,'grandes escalas angulares','large angular scales'],
    [/high[–−-]?ℓ Planck(?![a-z])/giu,'pequenas escalas angulares do Planck','small angular scales measured by Planck'],
    [/low[–−-]?ℓ Planck(?![a-z])/giu,'grandes escalas angulares do Planck','large angular scales measured by Planck'],
    [/high[–−-]?ℓ/giu,'pequenas escalas angulares','small angular scales'],
    [/low[–−-]?ℓ/giu,'grandes escalas angulares','large angular scales'],
    [/r_d|rdrag/gu,'régua acústica','acoustic ruler'],
    [/σ₈/gu,'amplitude das estruturas','structure amplitude'],
    [/S₈|\bS8\b/gu,'amplitude das estruturas ajustada à densidade de matéria','structure amplitude adjusted for matter density'],
    [/A razão He II\s*\/\s*Hβ/gu,'A razão entre as linhas de hélio ionizado e hidrogênio-beta','The ratio of ionised helium to hydrogen-beta emission lines'],
    [/The He II\s*\/\s*Hβ ratio/gu,'A razão entre as linhas de hélio ionizado e hidrogênio-beta','The ratio of ionised helium to hydrogen-beta emission lines'],
    [/He II\s*\/\s*Hβ\s*=\s*/giu,'razão entre as linhas de hélio ionizado e hidrogênio-beta de ','ratio of ionised helium to hydrogen-beta emission lines of '],
    [/He II\s*\/\s*Hβ/giu,'razão entre as linhas de hélio ionizado e hidrogênio-beta','ratio of ionised helium to hydrogen-beta emission lines'],
    [/12\s*\+\s*log\s*\(O\/H\)\s*<\s*/giu,'abundância de oxigênio na escala astronômica abaixo de ','oxygen abundance on the astronomical scale below '],
    [/12\s*\+\s*log\s*\(O\/H\)\s*=\s*/giu,'abundância de oxigênio na escala astronômica de ','oxygen abundance on the astronomical scale of '],
    [/12\s*\+\s*log\s*\(O\/H\)\s*≈\s*/giu,'abundância de oxigênio na escala astronômica de cerca de ','oxygen abundance on the astronomical scale of around '],
    [/12\s*\+\s*log\s*\(O\/H\)/giu,'abundância de oxigênio na escala astronômica','oxygen abundance on the astronomical scale'],
    [/ℓ\s*=\s*/gu,'multipolo angular de ','angular multipole of '],
    [/([0-9])\s*σ/gu,'$1 desvios-padrão','$1 standard deviations'],
    [/\bz\s*≤\s*/gu,'redshift até ','redshift at most '],
    [/\bz\s*<\s*/gu,'redshift abaixo de ','redshift below '],
    [/\bz\s*=\s*/gu,'redshift de ','redshift of '],
  ];
  const translated = names.reduce((value,[pattern,portuguese,english]) => value.replace(pattern,pt?portuguese:english),text);
  if (pt && translated.includes('o diferença no ajuste')) return translated.replace(/\bo diferença no ajuste/g, 'a diferença no ajuste');
  return /^[A-ZÀ-Ý]/u.test(text) ? translated.charAt(0).toLocaleUpperCase(locale) + translated.slice(1) : translated;
}
