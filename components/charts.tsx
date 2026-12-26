// Lightweight, dependency-free SVG charts. Charts that carry data a reader needs
// expose it as role="img" + aria-label; decorative ones stay aria-hidden.

const a11y = (label?: string) => (label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true });
const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);

export function Sparkline({
  values,
  color = 'var(--brand)',
  className = 'h-8 w-full',
  label,
}: {
  values: number[];
  color?: string;
  className?: string;
  label?: string;
}) {
  const w = 100;
  const h = 30;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const pts = values
    .map((v, i) => `${(i / (values.length - 1 || 1)) * w},${h - ((v - min) / range) * (h - 6) - 3}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} preserveAspectRatio="none" {...a11y(label)}>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function AreaLine({
  data,
  color = 'var(--brand)',
  height = 200,
  label = 'Trend',
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  label?: string;
}) {
  const W = 640;
  const H = 200;
  const pad = 14;
  const values = data.map((d) => d.value);
  const max = Math.max(...values, 10);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const x = (i: number) => pad + (i / (data.length - 1 || 1)) * (W - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / range) * (H - pad * 2);
  const line = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ');
  const area = `M ${x(0)},${H} L ${data.map((d, i) => `${x(i)},${y(d.value)}`).join(' L ')} L ${x(data.length - 1)},${H} Z`;
  const gridY = [0, 0.25, 0.5, 0.75, 1].map((f) => pad + f * (H - pad * 2));

  return (
    <div className="@container">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height }}
        {...a11y(`${label}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`)}
      >
        <defs>
          <linearGradient id="area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {gridY.map((gy, i) => (
          <line key={i} x1="0" x2={W} y1={gy} y2={gy} stroke="var(--line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={area} fill="url(#area-grad)" />
        <polyline
          points={line}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].value)} r="3.5" fill={color} vectorEffect="non-scaling-stroke" />
      </svg>
      {/* Labels sit under their points. In narrow cards every other label is
          hidden (counting back from "now") so they never run together. */}
      <div className="relative mt-2 h-4 text-[11px] text-subtle" aria-hidden>
        {data.map((d, i) => {
          const last = data.length - 1;
          const thin = (last - i) % 2 === 1;
          const align = i === 0 ? 'translate-x-0' : i === last ? '-translate-x-full' : '-translate-x-1/2';
          return (
            <span
              key={i}
              className={`absolute top-0 whitespace-nowrap ${align} ${thin ? 'hidden @md:inline' : ''}`}
              style={{ left: `${(x(i) / W) * 100}%` }}
            >
              {d.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function Donut({
  segments,
  size = 150,
  thickness = 20,
  centerLabel,
  centerValue,
  label,
}: {
  segments: { value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  label?: string;
}) {
  const r = (size - thickness) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const lens = segments.map((s) => (s.value / total) * circ);
  const offsets = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} {...a11y(label)}>
      <circle cx={c} cy={c} r={r} fill="none" stroke="var(--line)" strokeWidth={thickness} />
      {segments.map((s, i) => {
        const len = lens[i];
        return (
          <circle
            key={i}
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth={thickness}
            strokeDasharray={`${len} ${circ - len}`}
            strokeDashoffset={-offsets[i]}
            strokeLinecap="butt"
            transform={`rotate(-90 ${c} ${c})`}
          />
        );
      })}
      {centerValue && (
        <text x={c} y={c - 2} textAnchor="middle" className="fill-foreground" fontSize="26" fontWeight="600">
          {centerValue}
        </text>
      )}
      {centerLabel && (
        <text x={c} y={c + 16} textAnchor="middle" className="fill-muted" fontSize="11">
          {centerLabel}
        </text>
      )}
    </svg>
  );
}

export function Gauge({ value, size = 180 }: { value: number; size?: number }) {
  // NPS gauge, -100..100 over a top semicircle.
  const cx = size / 2;
  const cy = size * 0.56;
  const H = cy + 20; // room for the end labels
  const r = size * 0.42;
  const track = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  const len = Math.PI * r;
  const f = Math.max(0, Math.min(1, (value + 100) / 200));
  const color = value >= 50 ? 'var(--pos)' : value >= 0 ? 'var(--brand)' : 'var(--neg)';
  return (
    <svg width={size} height={H} viewBox={`0 0 ${size} ${H}`} className="overflow-visible" role="img" aria-label={`Net Promoter Score ${signed(value)}, on a scale from −100 to +100`}>
      <path d={track} fill="none" stroke="var(--line)" strokeWidth="14" strokeLinecap="round" />
      <path
        d={track}
        fill="none"
        stroke={color}
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={`${f * len} ${len}`}
      />
      <text x={cx} y={cy - 4} textAnchor="middle" className="fill-foreground" fontSize={size * 0.24} fontWeight="700">
        {value > 0 ? `+${value}` : value}
      </text>
      <text x={cx - r} y={cy + 16} textAnchor="middle" className="fill-subtle" fontSize="10">
        -100
      </text>
      <text x={cx + r} y={cy + 16} textAnchor="middle" className="fill-subtle" fontSize="10">
        +100
      </text>
    </svg>
  );
}
