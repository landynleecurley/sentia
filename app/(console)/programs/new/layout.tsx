import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'New program',
  description: 'Build a survey with personalization tokens and a live preview.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
