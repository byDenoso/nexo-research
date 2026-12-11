// Keep identifiers and signed numbers intact. Accept equivalent notation in both languages.
export function fold(text: string): string {
  return text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/ly[ -]?(?:alpha|alfa|α)/g,'lyα')
    .replace(/(?:δ|delta)[ _-]?(?:χ|chi)\^?2/g,'dchi2')
    .replace(/(?:hubble constant|constante de hubble|h[ _]?0\b)/g,'h0')
    .replace(/(?:cosmic microwave background|(?:radiacao cosmica de fundo|fundo cosmico) (?:de |em )?micro-ondas|radiacao cosmica de fundo)/g,'cmb')
    .replace(/(?:dark energy|energia escura)/g,'energia escura')
    .replace(/\s+/g,' ').trim();
}

export function matches(haystack: string, query: string) {
  return fold(query).split(' ').every(term => haystack.includes(term));
}

export const PAGE_SIZE = 24;
