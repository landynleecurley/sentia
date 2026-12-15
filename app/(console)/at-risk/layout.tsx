import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'At-risk accounts',
  description: 'Accounts likely to churn, ranked by a transparent risk model, with the play to save each one.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
