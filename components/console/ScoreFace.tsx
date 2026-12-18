import type { Sentiment } from '@/lib/data';

// A circular sentiment face — green smile / amber flat / rose frown — matching
// the app's sentiment tokens and the circular social-source logos beside it.
export function ScoreFace({
  sentiment,
  className = 'h-6 w-6',
}: {
  sentiment: Sentiment;
  className?: string;
}) {
  const c =
    sentiment === 'positive' ? 'var(--pos)' : sentiment === 'neutral' ? 'var(--neu)' : 'var(--neg)';
  const mouth =
    sentiment === 'positive'
      ? 'M8.4 13.2c1 1.6 2.4 2.4 3.6 2.4s2.6-.8 3.6-2.4'
      : sentiment === 'neutral'
        ? 'M9 14.2h6'
        : 'M8.4 15.4c1-1.6 2.4-2.4 3.6-2.4s2.6.8 3.6 2.4';
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" role="img" aria-label={sentiment}>
      {/* Outer edge sits on the box edge, like ReviewMark's inset ring, so a
          face and a review-site logo of the same class line up exactly. */}
      <circle cx="12" cy="12" r="11" fill="#fff" stroke={c} strokeWidth="2" />
      <circle cx="9" cy="10" r="1.15" fill={c} />
      <circle cx="15" cy="10" r="1.15" fill={c} />
      <path d={mouth} stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
