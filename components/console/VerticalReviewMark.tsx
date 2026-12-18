'use client';

import type { ComponentProps } from 'react';
import { useVertical } from '@/lib/vertical-context';
import { ReviewMark } from './ReviewMark';

// ReviewMark for server-rendered pages: the vertical is chosen in the browser,
// so its review-platform whitelist can only be read on the client.
export function VerticalReviewMark(props: Omit<ComponentProps<typeof ReviewMark>, 'sources'>) {
  const { vertical } = useVertical();
  return <ReviewMark {...props} sources={vertical.reviewSources} />;
}
