// Deterministic Employee Experience (EX) dataset — a parallel employee-listening
// surface (eNPS, engagement, drivers, comments). Seeded so SSR and client match.

import type { Sentiment } from './data';

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEPARTMENTS = ['Retail — Stores', 'Fulfillment & Warehouse', 'Customer Support', 'E-commerce', 'Merchandising', 'Marketing'];
export const DRIVERS = ['Recognition', 'Workload', 'Career growth', 'Manager support', 'Tools & resources', 'Work–life balance'];

export type DeptStat = {
  name: string;
  attention: string | null; // why this team needs attention, if it does
  headcount: number;
  enps: number; // -100..100
  engagement: number; // %
  participation: number; // %
  trend: number; // delta vs prior quarter
};
export type DriverStat = { driver: string; favorable: number; impact: number };
export type EmpComment = { id: string; text: string; sentiment: Sentiment; dept: string; when: string };

const EMP_VERBATIMS: { t: string; s: Sentiment }[] = [
  { t: 'My manager genuinely has my back — best team I’ve worked on.', s: 'positive' },
  { t: 'There’s real room to grow here, and I feel it.', s: 'positive' },
  { t: 'I feel recognized for the work I put in.', s: 'positive' },
  { t: 'Pay is about what I expected for the role.', s: 'neutral' },
  { t: 'It’s fine — nothing amazing, nothing terrible.', s: 'neutral' },
  { t: 'Scheduling is unpredictable, which makes planning hard.', s: 'negative' },
  { t: 'We’re constantly short-staffed and people are burning out.', s: 'negative' },
  { t: 'No recognition, and the scheduling is chaotic.', s: 'negative' },
  { t: 'Career growth here is basically nonexistent right now.', s: 'negative' },
  { t: 'The equipment keeps breaking and no one fixes it.', s: 'negative' },
];

export function buildEX(deptNames: string[] = DEPARTMENTS) {
  const rnd = mulberry32(70260702);
  const int = (lo: number, hi: number) => Math.floor(rnd() * (hi - lo + 1)) + lo;

  const departments: DeptStat[] = deptNames.map((name) => ({
    name,
    headcount: int(9, 42),
    enps: int(-18, 66),
    engagement: int(58, 90),
    participation: int(62, 95),
    trend: int(-9, 10),
    attention: null as string | null,
  }));
  // A team needs attention when eNPS is negative, engagement is low, or eNPS is
  // falling sharply against last quarter.
  for (const d of departments) {
    const reasons = [
      d.enps < 0 && 'negative eNPS',
      d.engagement < 65 && 'low engagement',
      d.trend <= -5 && 'eNPS falling',
    ].filter(Boolean);
    d.attention = reasons.length ? reasons.join(', ') : null;
  }

  const total = departments.reduce((s, d) => s + d.headcount, 0);
  const wavg = (pick: (d: DeptStat) => number) =>
    Math.round(departments.reduce((s, d) => s + pick(d) * d.headcount, 0) / total);

  const drivers: DriverStat[] = DRIVERS.map((driver) => {
    const favorable = int(38, 86);
    return { driver, favorable, impact: Math.round((favorable / 100) * int(30, 70)) / 10 };
  }).sort((a, b) => b.impact - a.impact);

  const comments: EmpComment[] = EMP_VERBATIMS.map((v, i) => ({
    id: `e${i}`,
    text: v.t,
    sentiment: v.s,
    dept: deptNames[int(0, deptNames.length - 1)],
    when: `${int(1, 5)}d ago`,
  }));

  return {
    departments,
    drivers,
    comments,
    total,
    enps: wavg((d) => d.enps),
    engagement: wavg((d) => d.engagement),
    participation: wavg((d) => d.participation),
    atRiskDepts: departments.filter((d) => d.attention).length,
  };
}

export const EX = buildEX();
