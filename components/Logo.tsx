import Link from 'next/link';

// Sentia mark — a brand tile with an experience "pulse" waveform.
export function Logo({
  href = '/',
  className = '',
  size = 28,
}: {
  href?: string;
  className?: string;
  size?: number;
}) {
  return (
    <Link
      href={href}
      aria-label="Sentia home"
      className={`inline-flex items-center gap-2.5 font-semibold tracking-tight ${className}`}
    >
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
        <rect width="32" height="32" rx="8" fill="var(--brand)" />
        <path
          d="M6 18h4l2.6-7 3.4 12 2.4-8 1.6 3H26"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-lg">Sentia</span>
    </Link>
  );
}
