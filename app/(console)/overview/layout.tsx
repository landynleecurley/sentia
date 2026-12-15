import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Overview',
  description: 'NPS, CSAT, customer effort and sentiment at a glance, benchmarked against the industry.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
