import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SEO Checker by Spinah — Free Website SEO Analysis Tool',
  description:
    'Analyze your website SEO performance with Spinah\'s free SEO checker. Get detailed reports on meta data, page quality, link structure, server configuration, and actionable recommendations.',
  keywords: 'SEO checker, SEO analysis, website analyzer, free SEO tool, Spinah',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-navy-950 text-gray-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
