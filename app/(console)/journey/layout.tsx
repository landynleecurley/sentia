import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Journey analytics',
  description: 'Experience health at each stage of the customer journey.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
