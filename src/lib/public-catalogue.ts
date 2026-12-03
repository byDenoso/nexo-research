import type {Result} from './schemas.ts';

export const heldResults = new Set([
  // Theoretical chain and bibliographic searches.
  'T-5dd5dbe490a8', 'T-9cdf8dcdf082', 'T-02f7489641ed', 'T-1835cc9958da',
  'T-da1718e2d9b8', 'T-1ce99e7e0634', 'T-bf77ab2aa7e0', 'T-7fee1af7c420',
  // Numerical verification, methods-only material and legacy Pantheon+ simulation.
  'T-9537693865ff', 'T-6b4cb4922cd0',
]);

export function isPublicResult(id: string, question: string): boolean {
  return !heldResults.has(id) && !/^(?:In DESI DR1, do |With expansion fixed at )/i.test(question);
}

export function publicLines(result: Result): Result['lines'] {
  const question = result.question.en;
  if (result.id === 'T-f9a449cdf10f') return ['galaxies'];
  const galaxyResearch = /JWST|little red dot|metal-poor|nebular|star-forming|extragalactic/i.test(question);
  const lines = result.lines.filter(line => line !== 'anomalies' && (line !== 'galaxies' || galaxyResearch));
  return lines.length ? lines : ['reproducibility'];
}
