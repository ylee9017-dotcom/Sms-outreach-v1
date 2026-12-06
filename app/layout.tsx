import type { Metadata } from 'next';
import { Outfit, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'VORQIVA | Professional Business Websites — Think Digital. Grow Bigger.',
  description:
    'Pick a live website design below and get a custom preview link within one business hour.',
  openGraph: {
    title: 'VORQIVA | Professional Business Websites — Think Digital. Grow Bigger.',
    description:
      'Pick a live website design below and get a custom preview link within one business hour.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VORQIVA | Professional Business Websites — Think Digital. Grow Bigger.',
    description:
      'Pick a live website design below and get a custom preview link within one business hour.',
  },
  icons: {
    icon: [
      {
        url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="%23050816"/><path d="M12 16H24L35 37L29 48L12 16Z" fill="%2300D5FF"/><path d="M52 16H40L32 30L37 38L52 16Z" fill="%239634F8"/></svg>',
        type: 'image/svg+xml',
      },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${outfit.variable} ${inter.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[#050816] text-white overflow-x-hidden selection:bg-[#395adc] selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
