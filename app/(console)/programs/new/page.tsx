import type { Metadata } from 'next';
import { SurveyBuilder } from '@/components/console/SurveyBuilder';

export const metadata: Metadata = {
  title: 'New program',
  description: 'Build a survey with personalization tokens and a live preview.',
};

export default function NewProgramPage() {
  return <SurveyBuilder edit={null} />;
}
