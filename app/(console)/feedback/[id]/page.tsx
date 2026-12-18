import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RESPONSES } from '@/lib/data';
import { ResponseView } from './ResponseView';

// One response's own page, at /feedback/<id> (e.g. /feedback/r2248). Rendered
// on request; everything on it is worked out in the browser from the seeded
// dataset and the shared feedback store.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = RESPONSES.find((x) => x.id === id);
  return { title: r ? `Response from ${r.customer}` : 'Response' };
}

export default async function ResponsePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!RESPONSES.some((r) => r.id === id)) notFound();
  return <ResponseView id={id} />;
}
