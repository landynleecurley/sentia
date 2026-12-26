import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const DESCRIPTION =
  'Sentia captures feedback across every channel, understands it with AI, and helps your teams act — closing the loop on customer and employee experience. A live portfolio demo with sample data.';

export const metadata: Metadata = {
  metadataBase: new URL('https://sentia.landyncurley.com'),
  title: {
    default: 'Sentia — The Experience Management Platform',
    template: '%s · Sentia',
  },
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: 'Sentia',
    title: 'Sentia — The Experience Management Platform',
    description: DESCRIPTION,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sentia — The Experience Management Platform',
    description: DESCRIPTION,
  },
};

// Draw to the screen's edges, so the console's bottom bars can sit clear of the
// home indicator with env(safe-area-inset-bottom).
export const viewport: Viewport = { viewportFit: 'cover', themeColor: '#ffffff' };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
