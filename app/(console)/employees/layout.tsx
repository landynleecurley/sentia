import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Employee experience',
  description: 'Employee experience: eNPS, engagement and what drives it, by department.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
