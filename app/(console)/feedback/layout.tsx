import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Feedback',
  description: 'Every response across every channel, with filters, AI reply drafts and case creation.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
