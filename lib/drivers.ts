// Root-cause / driver analysis: for each theme, how much does its presence move
// the experience score vs. its absence (impact), and what revenue is exposed.
// All derived deterministically from the seeded RESPONSES.

import { RESPONSES, THEMES, overallScore } from './data';
import { revenueAtRiskByTheme } from './risk';

const r1 = (n: number) => Math.round(n * 10) / 10;

export type Driver = {
  theme: string;
  count: number;
  share: number; // % of all responses mentioning it
  avgWith: number; // avg overall score when present
  avgWithout: number; // avg overall score when absent
  impact: number; // avgWith − avgWithout (negative = drags score down)
  sentiment: number; // net −100..100
  negShare: number;
  revenueExposure: number; // probability-weighted revenue at risk attributed to this theme
  priority: number;
};

export function drivers(): Driver[] {
  const N = RESPONSES.length || 1;
  const exposure = revenueAtRiskByTheme();
  return THEMES.map((theme) => {
    const withT = RESPONSES.filter((r) => r.themes.includes(theme));
    const without = RESPONSES.filter((r) => !r.themes.includes(theme));
    const count = withT.length;
    const avgWith = r1(withT.reduce((a, r) => a + overallScore(r), 0) / (count || 1));
    const avgWithout = r1(without.reduce((a, r) => a + overallScore(r), 0) / (without.length || 1));
    const pos = withT.filter((r) => r.sentiment === 'positive').length;
    const neg = withT.filter((r) => r.sentiment === 'negative').length;
    const impact = r1(avgWith - avgWithout);
    return {
      theme,
      count,
      share: Math.round((count / N) * 100),
      avgWith,
      avgWithout,
      impact,
      sentiment: count ? Math.round(((pos - neg) / count) * 100) : 0,
      negShare: count ? Math.round((neg / count) * 100) : 0,
      revenueExposure: Math.round((exposure.get(theme) ?? 0) / 1000) * 1000,
      priority: Math.round(Math.abs(impact) * Math.sqrt(count) * 10),
    };
  }).sort((a, b) => a.impact - b.impact); // most negative impact first
}
