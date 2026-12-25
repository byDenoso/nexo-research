// Normalise spelling and notation only. Keep scientific signs and human-readable paths.
export function fold(text: string): string {
  return text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/ly[ -]?(?:alpha|alfa|α)/g,'lyα')
    .replace(/(?:δ|delta)[ _-]?(?:χ|chi)\^?2/g,'dchi2')
    .replace(/(?:ω|omega)[ _]?m\b/g,'omegam')
    .replace(/\bw[ _]?0[\s,–—−/-]*w[ _]?a\b/g,'w0wa')
    .replace(/\bs[ _]?8\b/g,'s8')
    .replace(/(?:hubble constant|constante de hubble|\bh[ _]?0\b)/g,'h0')
    .replace(/(?:cosmic microwave background|(?:radiacao cosmica de fundo|fundo cosmico) (?:de |em )?micro-ondas|radiacao cosmica de fundo)/g,'cmb')
    .replace(/(?:dark[ -]energy|energia escura)/g,'energia escura')
    .replace(/\b(supernovas|supernovae)\b/g,'supernova')
    .replace(/\s+/g,' ').trim();
}

// Only fixed, known terms enter these expressions. "ACT" must not match "impact".
const tokens = new Map(['act','mpc','wise','ogle','cfht','spt','cmb','bao','desi','des','cpl','s8','h0','gaia','erosita','jwst','planck','omegam','w0wa','dr1','dr2']
  .map(term => [term, new RegExp('(?:^|[^\\p{L}\\p{N}])'+term+'(?=$|[^\\p{L}\\p{N}])','u')]));

export function matches(haystack: string, query: string) {
  return fold(query).split(' ').every(term => tokens.get(term)?.test(haystack) ?? haystack.includes(term));
}

export const PAGE_SIZE = 24;

// matches() looks up independent terms. A word only needs to travel once per index.
export const keywords = (text: string) => [...new Set(fold(text).split(' '))].join(' ');
export type Resource = {path:string; pt:string; en:string; keywords:string};
export function findResources(index: Resource[], query: string) {
  const term = fold(query);
  return term.length >= 2 ? index.filter(item => matches(item.keywords, term)) : [];
}
