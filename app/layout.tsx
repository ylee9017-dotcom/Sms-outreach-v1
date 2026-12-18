import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Pick Your Business Website | VORQIVA',
  description:
    'Pick a ready-made website design from three price tiers and get your live website link within 1 hour. Every design is sold only once.',
  openGraph: {
    title: 'Pick Your Business Website | VORQIVA',
    description:
      'Pick a ready-made website design from three price tiers and get your live website link within 1 hour.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pick Your Business Website | VORQIVA',
    description:
      'Pick a ready-made website design from three price tiers and get your live website link within 1 hour.',
  },
  icons: {
    icon: [
      {
        url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="%232f5bea"/><path d="M16 18H26L34 36L29 46L16 18Z" fill="%23ffffff"/><path d="M48 18H38L32 30L36 37L48 18Z" fill="%23c7d7ff"/></svg>',
        type: 'image/svg+xml',
      },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="scroll-smooth">
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[var(--vq-bg)] text-[var(--vq-ink)] overflow-x-hidden selection:bg-[var(--vq-brand)] selection:text-[var(--vq-brand-ink)]"
      >
        {children}
      </body>
    </html>
  );
}
