'use client';

import { useVertical } from '@/lib/vertical-context';
import { sourceDetail } from '@/lib/sources';
import type { Channel } from '@/lib/data';

// Where a response came from, in words: "Email", "Google review", "Instagram
// message". `long` gives the full sentence ("Direct message to our Instagram
// account"). A client component because the platforms depend on the vertical,
// which is chosen in the browser.
export function SourceLabel({
  r,
  long = false,
}: {
  r: { id: string; channel: Channel; program: string };
  long?: boolean;
}) {
  const { vertical } = useVertical();
  const d = sourceDetail(r, vertical.reviewSources);
  if (!d) return <>{r.channel}</>;
  return <span title={long ? undefined : d.detail}>{long ? d.detail : d.label}</span>;
}
