export interface UrlFlags {
  demo: boolean;
  useGpu: boolean;
  owlPointerOnly: boolean;
  score: number | null;
}

const minScore = 0.05;
const maxScore = 0.95;

export function readUrlFlags(search: string): UrlFlags {
  const params = new URLSearchParams(search);
  const scoreText = params.get('score');
  const score = scoreText === null ? Number.NaN : Number.parseFloat(scoreText);
  return {
    demo: params.get('demo') === '1',
    useGpu: params.get('delegate') === 'gpu',
    owlPointerOnly: params.get('owl') === 'pointer',
    score: Number.isFinite(score) && score >= minScore && score <= maxScore ? score : null,
  };
}

export const urlFlags: UrlFlags = readUrlFlags(window.location.search);
