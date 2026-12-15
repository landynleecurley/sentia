import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Customers',
  description: 'Every customer’s feedback stitched into one timeline, with lifetime score and revenue.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
