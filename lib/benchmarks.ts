// Industry benchmark reference points so you can see where your scores sit
// against peers. Static, plausible constants for a Retail & Hospitality cohort.

export type BenchMetric = {
  key: 'NPS' | 'CSAT' | 'CES';
  label: string;
  industry: number; // cohort median
  top: number; // top-quartile threshold
  min: number; // scale bounds (for positioning)
  max: number;
  higherIsBetter: boolean;
  fmt: (v: number) => string;
};

export const INDUSTRY = 'Footwear & apparel retail';

export const BENCHMARKS: BenchMetric[] = [
  { key: 'NPS', label: 'Net Promoter Score', industry: 32, top: 54, min: -10, max: 70, higherIsBetter: true, fmt: (v) => (v > 0 ? `+${v}` : `${v}`) },
  { key: 'CSAT', label: 'CSAT', industry: 4.1, top: 4.6, min: 3, max: 5, higherIsBetter: true, fmt: (v) => `${v.toFixed(1)}/5` },
  { key: 'CES', label: 'Customer Effort', industry: 3.4, top: 2.4, min: 1.5, max: 5, higherIsBetter: false, fmt: (v) => `${v.toFixed(1)}/7` },
];

// Position on a "worse → better" 0..1 axis, so every bar reads left-to-right.
export function frac(m: BenchMetric, v: number): number {
  const f = (v - m.min) / (m.max - m.min);
  return Math.max(0, Math.min(1, m.higherIsBetter ? f : 1 - f));
}

// 50th percentile at the cohort median, 75th at the top-quartile threshold.
export function percentile(m: BenchMetric, v: number): number {
  const span = m.top - m.industry || 1;
  return Math.max(1, Math.min(99, Math.round(50 + ((v - m.industry) / span) * 25)));
}

export function vsIndustry(m: BenchMetric, v: number): number {
  return Math.round((v - m.industry) * 10) / 10;
}

export function beating(m: BenchMetric, v: number): boolean {
  return m.higherIsBetter ? v >= m.industry : v <= m.industry;
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}
