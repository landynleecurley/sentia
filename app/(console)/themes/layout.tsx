import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Text Analytics',
  description: 'Text analytics: the themes driving scores, mined from open-text feedback.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
