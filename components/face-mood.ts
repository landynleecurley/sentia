// Which face a score-impact value gets. Kept free of JSX so it can be unit
// tested with plain Node (see face-mood.test.ts).

export type Mood = 'smile' | 'neutral' | 'frown';

// Impacts within ±NEUTRAL_THRESHOLD points barely move the score, so they get
// a flat mouth. The boundaries themselves are not neutral: −0.15 frowns, +0.15 smiles.
export const NEUTRAL_THRESHOLD = 0.15;

// Below this bubble radius (px) a face is too small to read, so it's hidden.
export const MIN_FACE_RADIUS = 10;

export function moodFor(impact: number): Mood {
  if (impact <= -NEUTRAL_THRESHOLD) return 'frown';
  if (impact >= NEUTRAL_THRESHOLD) return 'smile';
  return 'neutral';
}
