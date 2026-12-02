import copyRows from '../../data/curated/record-copy.json' with {type: 'json'};

// Editorial presentation only. The original records remain intact for source identity,
// catalogue classification and reproducibility. Exact matches prevent scope drift.
let copyByOriginal: Map<string, string> | undefined;

export function recordCopy(text: string): string {
  copyByOriginal ??= new Map(copyRows.map(({before, after}) => [before, after]));
  return copyByOriginal.get(text) ?? text;
}
