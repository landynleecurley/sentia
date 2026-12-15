// Which mood a driver's score impact maps to, using the same three moods as
// ScoreFace (the face in the Feedback page's Overall Score column). Kept free
// of JSX so it can be unit tested with plain Node (see face-mood.test.ts).
import type { Sentiment } from '@/lib/data';

// Impacts within ±NEUTRAL_THRESHOLD points barely move the score, so they read
// as neutral. The boundaries themselves are not neutral: −0.15 is negative and
// +0.15 is positive.
export const NEUTRAL_THRESHOLD = 0.15;

// Bubbles narrower than this (px) are too small for a readable face.
export const MIN_FACE_DIAMETER = 20;

// The face takes about 60% of the bubble's diameter.
export const FACE_SCALE = 0.6;

export function moodFor(impact: number): Sentiment {
  if (impact <= -NEUTRAL_THRESHOLD) return 'negative';
  if (impact >= NEUTRAL_THRESHOLD) return 'positive';
  return 'neutral';
}
