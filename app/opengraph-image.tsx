import { ImageResponse } from 'next/og';
import { inRange, nps, csat, sentimentSplit } from '@/lib/data';

// Share preview for every page: the brand, the pitch and the demo's live numbers.
export const alt = 'Sentia: an experience management platform demo';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  const last30 = inRange(30);
  const stats = [
    { label: 'NPS', value: `+${nps(last30)}` },
    { label: 'CSAT', value: `${csat(last30).toFixed(1)}/5` },
    { label: 'Positive', value: `${sentimentSplit(last30).positive}%` },
  ];
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: 'linear-gradient(135deg, #0e1526 0%, #1e1b4b 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: '#4f46e5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 38,
              fontWeight: 700,
            }}
          >
            S
          </div>
          <div style={{ fontSize: 44, fontWeight: 700 }}>Sentia</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, maxWidth: 980 }}>
            Every experience, understood and acted on.
          </div>
          <div style={{ fontSize: 30, color: 'rgba(255,255,255,0.7)', maxWidth: 940 }}>
            A live demo of an experience management platform: feedback, text analytics, churn risk and case management.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 24 }}>
          {stats.map((s) => (
            <div
              key={s.label}
              style={{
                display: 'flex',
                flexDirection: 'column',
                padding: '18px 28px',
                borderRadius: 16,
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.15)',
              }}
            >
              <div style={{ fontSize: 22, color: 'rgba(255,255,255,0.6)' }}>{s.label}</div>
              <div style={{ fontSize: 44, fontWeight: 700 }}>{s.value}</div>
            </div>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto', fontSize: 26, color: '#a5b4fc' }}>
            sentia.landyncurley.com
          </div>
        </div>
      </div>
    ),
    size,
  );
}
