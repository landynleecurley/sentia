import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cases',
  description: 'Close-the-loop case board for unhappy customers: owners, priorities, SLAs and status.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
