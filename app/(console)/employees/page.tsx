'use client';

import { useMemo } from 'react';
import { UserMinus, Activity, Users, AlertTriangle, TrendingUp, TrendingDown, Sparkles } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentTag } from '@/components/console/ui';
import { Gauge } from '@/components/charts';
import { buildEX } from '@/lib/ex';
import { useVertical } from '@/lib/vertical-context';

export default function EmployeesPage() {
  const { vertical } = useVertical();
  const { departments, drivers, comments, total, enps, engagement, participation, atRiskDepts } = useMemo(
    () => buildEX(vertical.employeeDepartments),
    [vertical],
  );
  const maxImpact = Math.max(...drivers.map((d) => d.impact), 1);

  return (
    <div>
      <PageHead
        title="Employee Experience"
        subtitle="Listen to your teams the way you listen to customers — engagement, eNPS, and what drives them."
      />

      {/* Summary */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 max-sm:[&>*:first-child]:col-span-2 max-sm:[&>*:last-child]:col-span-2">
        <Card className="flex items-center justify-between p-5">
          <div>
            <p className="text-sm font-medium text-muted">Employee NPS</p>
            <p className="mt-1 text-xs text-muted">{total} employees</p>
          </div>
          <Gauge value={enps} size={120} />
        </Card>
        <Stat icon={Activity} tone="text-brand" bg="bg-brand-soft" value={`${engagement}%`} label="Engagement" />
        <Stat icon={Users} tone="text-pos-ink" bg="bg-pos/10" value={`${participation}%`} label="Survey participation" />
        <Stat icon={AlertTriangle} tone="text-neg-ink" bg="bg-neg/10" value={String(atRiskDepts)} label="Teams needing attention (flagged in the table)" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {/* Departments */}
        <Card className="overflow-hidden">
          <div className="border-b p-4">
            <h3 className="font-semibold">By department</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="stack-table w-full text-sm sm:min-w-[560px]">
              <thead>
                <tr className="border-b text-left text-xs text-muted">
                  <th className="px-4 py-3 font-medium">Department</th>
                  <th className="py-3 font-medium">Headcount</th>
                  <th className="py-3 font-medium">eNPS</th>
                  <th className="py-3 font-medium">Engagement</th>
                  <th className="py-3 pr-4 font-medium">Trend</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((d) => (
                  <tr key={d.name} className="border-b last:border-0">
                    <td className="st-title px-4 py-3">
                      <span className="font-medium">{d.name}</span>
                      {d.attention && (
                        <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-neg-ink">
                          <AlertTriangle className="h-3 w-3" /> Needs attention: {d.attention}
                        </span>
                      )}
                    </td>
                    <td data-label="Headcount" className="py-3 text-muted">{d.headcount}</td>
                    <td data-label="eNPS" className="py-3">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                          d.enps >= 20 ? 'bg-pos/10 text-pos-ink' : d.enps < 0 ? 'bg-neg/10 text-neg-ink' : 'bg-neu/10 text-neu-ink'
                        }`}
                      >
                        {d.enps > 0 ? `+${d.enps}` : d.enps}
                      </span>
                    </td>
                    <td data-label="Engagement" className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-line">
                          <div
                            className={`h-full rounded-full ${d.engagement >= 75 ? 'bg-pos' : d.engagement >= 65 ? 'bg-neu' : 'bg-neg'}`}
                            style={{ width: `${d.engagement}%` }}
                          />
                        </div>
                        <span className="text-muted">{d.engagement}%</span>
                      </div>
                    </td>
                    <td data-label="Trend" className="py-3 pr-4">
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                          d.trend >= 0 ? 'text-pos-ink' : d.trend <= -5 ? 'bg-neg/10 text-neg-ink' : 'text-neg-ink'
                        }`}
                        title="eNPS change vs last quarter"
                      >
                        {d.trend >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                        {d.trend > 0 ? `+${d.trend}` : d.trend}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Drivers */}
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" />
            <h3 className="font-semibold">Engagement drivers</h3>
          </div>
          <p className="mb-3 mt-0.5 text-xs text-muted">Favorable %, ranked by impact on engagement</p>
          <div className="space-y-3">
            {drivers.map((d) => (
              <div key={d.driver}>
                <div className="mb-0.5 flex items-center justify-between text-sm">
                  <span>{d.driver}</span>
                  <span className="text-muted">
                    {d.favorable}% · impact {d.impact}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-line">
                  <div
                    className={`h-full rounded-full ${d.favorable >= 70 ? 'bg-pos' : d.favorable >= 55 ? 'bg-neu' : 'bg-neg'}`}
                    style={{ width: `${(d.impact / maxImpact) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Comments */}
      <Card className="mt-4 overflow-hidden">
        <div className="border-b p-4">
          <h3 className="font-semibold">What employees are saying</h3>
        </div>
        <div className="divide-y">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-3 p-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                <UserMinus className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm">“{c.text}”</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <SentimentTag sentiment={c.sentiment} />
                  <span className="text-xs text-muted">
                    {c.dept} · {c.when}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Stat({
  icon: Icon,
  tone,
  bg,
  value,
  label,
}: {
  icon: typeof Activity;
  tone: string;
  bg: string;
  value: string;
  label: string;
}) {
  return (
    <Card className="flex items-center gap-3 p-4 max-sm:flex-col max-sm:items-start max-sm:gap-2">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${bg} ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-2xl font-semibold">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </Card>
  );
}
