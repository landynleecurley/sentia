import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import type { Sentiment } from '@/lib/data';

export function Card({ className = '', children }: { className?: string; children: React.ReactNode }) {
  return <div className={`rounded-xl border bg-card ${className}`}>{children}</div>;
}

const SENT: Record<Sentiment, { label: string; cls: string; dot: string }> = {
  positive: { label: 'Positive', cls: 'bg-pos/10 text-pos', dot: 'bg-pos' },
  neutral: { label: 'Neutral', cls: 'bg-neu/10 text-neu', dot: 'bg-neu' },
  negative: { label: 'Negative', cls: 'bg-neg/10 text-neg', dot: 'bg-neg' },
};

export function SentimentTag({ sentiment, className = '' }: { sentiment: Sentiment; className?: string }) {
  const s = SENT[sentiment];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${s.cls} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export function Delta({
  value,
  suffix = '',
  invert = false,
}: {
  value: number;
  suffix?: string;
  invert?: boolean;
}) {
  const up = value >= 0;
  const good = invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${good ? 'text-pos' : 'text-neg'}`}>
      <Icon className="h-3.5 w-3.5" />
      {up ? '+' : ''}
      {value}
      {suffix}
    </span>
  );
}

export function SentimentBar({
  positive,
  neutral,
  negative,
  className = '',
}: {
  positive: number;
  neutral: number;
  negative: number;
  className?: string;
}) {
  return (
    <div className={`flex h-2 overflow-hidden rounded-full bg-line ${className}`}>
      <div className="bg-pos" style={{ width: `${positive}%` }} />
      <div className="bg-neu" style={{ width: `${neutral}%` }} />
      <div className="bg-neg" style={{ width: `${negative}%` }} />
    </div>
  );
}
