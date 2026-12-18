'use client';

import { useVertical } from '@/lib/vertical-context';
import { sourceDetail } from '@/lib/sources';
import type { Channel } from '@/lib/data';

// Where a response came from, in words: "Email", "SMS", "Google review".
// `long` gives the full sentence ("Review on our Google Business Profile"). A
// client component because the review sites depend on the vertical, which is
// chosen in the browser.
export function SourceLabel({
  r,
  long = false,
}: {
  r: { id: string; channel: Channel; program: string; segment?: string };
  long?: boolean;
}) {
  const { vertical } = useVertical();
  const d = sourceDetail(r, vertical);
  if (!d) return <>{r.channel}</>;
  return <span title={long ? undefined : d.detail}>{long ? d.detail : d.label}</span>;
}
