import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Industry presets, AI brand voice, integrations and API access for the demo workspace.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
