import { MIN_FACE_RADIUS, type Mood } from './face-mood';

export { moodFor, NEUTRAL_THRESHOLD, MIN_FACE_RADIUS, type Mood } from './face-mood';

// Mouth paths in units of the radius r, centred on (0, 0).
const MOUTH: Record<Mood, (r: number) => string> = {
  smile: (r) => `M ${-0.35 * r} ${0.25 * r} Q 0 ${0.6 * r} ${0.35 * r} ${0.25 * r}`,
  frown: (r) => `M ${-0.35 * r} ${0.45 * r} Q 0 ${0.1 * r} ${0.35 * r} ${0.45 * r}`,
  neutral: (r) => `M ${-0.3 * r} ${0.35 * r} L ${0.3 * r} ${0.35 * r}`,
};

// The face drawn inside a bubble of radius r: two eyes and a stroked mouth,
// all proportional to r. Uses currentColor so forced-colors mode can repaint
// it (to CanvasText) rather than dropping it. Purely decorative: the bubble
// that holds it carries the accessible name.
export function FaceGlyph({ mood, r }: { mood: Mood; r: number }) {
  return (
    <g style={{ pointerEvents: 'none' }} aria-hidden>
      <circle cx={-0.3 * r} cy={-0.2 * r} r={0.08 * r} fill="currentColor" />
      <circle cx={0.3 * r} cy={-0.2 * r} r={0.08 * r} fill="currentColor" />
      <path d={MOUTH[mood](r)} fill="none" stroke="currentColor" strokeWidth={0.07 * r} strokeLinecap="round" />
    </g>
  );
}

// A face as a standalone inline SVG of size 2r, absolutely positioned over (or
// placed beside) a bubble. Hidden below MIN_FACE_RADIUS unless `force` is set
// (legend swatches are deliberately small and sit next to a text label).
export function FaceIcon({
  mood,
  r,
  color = 'var(--foreground)',
  className = '',
  force = false,
}: {
  mood: Mood;
  r: number;
  color?: string;
  className?: string;
  force?: boolean;
}) {
  if (r < MIN_FACE_RADIUS && !force) return null;
  return (
    <svg
      width={2 * r}
      height={2 * r}
      viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`}
      className={`pointer-events-none ${className}`}
      style={{ color }}
      aria-hidden
      focusable="false"
    >
      <FaceGlyph mood={mood} r={r} />
    </svg>
  );
}

// A filled bubble with its face, for legends and summary cards. fill="none"
// draws an outline instead (the legend's "either colour" neutral swatch).
export function FaceBubble({
  mood,
  fill,
  size = 14,
  className = '',
}: {
  mood: Mood;
  fill: string;
  size?: number;
  className?: string;
}) {
  const r = size / 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-r} ${-r} ${size} ${size}`}
      className={`shrink-0 ${className}`}
      aria-hidden
      focusable="false"
    >
      {fill === 'none' ? (
        <circle r={r - 0.75} fill="none" stroke="var(--subtle)" strokeWidth={1} />
      ) : (
        <circle r={r - 0.5} fill={fill} fillOpacity={0.78} />
      )}
      <g style={{ color: 'var(--foreground)' }}>
        <FaceGlyph mood={mood} r={r} />
      </g>
    </svg>
  );
}
