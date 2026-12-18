import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SurveyBuilder } from '@/components/console/SurveyBuilder';
import { PROGRAMS, isListening, programSlug } from '@/lib/data';

// Listening programs collect reviews and posts; there's no survey to edit.
const editable = PROGRAMS.filter((p) => !isListening(p));
const find = (slug: string) => editable.find((p) => programSlug(p.name) === slug);

export function generateStaticParams() {
  return editable.map((p) => ({ slug: programSlug(p.name) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const program = find(slug);
  return { title: program ? `Edit ${program.name}` : 'Program' };
}

export default async function EditSurveyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = find(slug);
  if (!program) notFound();
  return <SurveyBuilder edit={{ program, slug }} />;
}
