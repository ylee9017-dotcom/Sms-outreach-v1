import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Facebook, Globe, Instagram, Mail, Music2, Phone } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { FooterSection } from '@/components/FooterSection';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';

export const metadata: Metadata = {
  title: 'Contact Us | VORQIVA',
  description:
    'Direct contact channels for VORQIVA: +1 (909) 515-7207, graysonjames.roi@gmail.com, vorqiva.gardentiger1.chatgpt.site, Instagram, TikTok, and Facebook.',
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[var(--vq-bg)] text-[var(--vq-ink)] flex flex-col">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6 space-y-8">
          <div>
            <p className="font-[var(--font-display)] text-xs font-bold tracking-[0.08em] uppercase text-[var(--vq-brand)] mb-1.5">
              Direct Contact
            </p>
            <h1 className="font-[var(--font-display)] text-[clamp(1.75rem,4.5vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[var(--vq-ink)] [text-wrap:balance]">
              Reach VORQIVA directly
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[var(--vq-mute)] max-w-xl">
              Call, email, or message us anytime about a website design or custom business package.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Primary Links */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--vq-brand)]">
                Primary links
              </h2>

              <a
                href={`mailto:${VORQIVA_CONFIG.email}`}
                className="flex items-center gap-3.5 p-4 rounded-[14px] border-2 border-[var(--vq-line)] bg-[var(--vq-card)] hover:border-[var(--vq-brand)] transition-colors"
              >
                <div className="w-11 h-11 rounded-[10px] bg-[var(--vq-soft)] text-[var(--vq-brand)] flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs text-[var(--vq-mute)]">Email</span>
                  <strong className="text-sm sm:text-base font-bold text-[var(--vq-ink)] break-all">
                    {VORQIVA_CONFIG.email}
                  </strong>
                </div>
              </a>

              <a
                href={VORQIVA_CONFIG.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3.5 p-4 rounded-[14px] border-2 border-[var(--vq-line)] bg-[var(--vq-card)] hover:border-[var(--vq-brand)] transition-colors"
              >
                <div className="w-11 h-11 rounded-[10px] bg-[var(--vq-soft)] text-[var(--vq-brand)] flex items-center justify-center shrink-0">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs text-[var(--vq-mute)]">Website</span>
                  <strong className="text-sm sm:text-base font-bold text-[var(--vq-ink)] break-all">
                    vorqiva.gardentiger1.chatgpt.site
                  </strong>
                </div>
              </a>

              <a
                href={VORQIVA_CONFIG.phoneHref}
                className="flex items-center gap-3.5 p-4 rounded-[14px] border-2 border-[var(--vq-line)] bg-[var(--vq-card)] hover:border-[var(--vq-brand)] transition-colors"
              >
                <div className="w-11 h-11 rounded-[10px] bg-[var(--vq-soft)] text-[var(--vq-brand)] flex items-center justify-center shrink-0">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs text-[var(--vq-mute)]">Phone</span>
                  <strong className="text-sm sm:text-base font-bold font-mono tabular-nums text-[var(--vq-ink)]">
                    {VORQIVA_CONFIG.phoneDisplay}
                  </strong>
                </div>
              </a>
            </div>

            {/* Secondary Links & CTA */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--vq-mute)]">
                Secondary links
              </h2>

              <div className="grid grid-cols-3 gap-2.5">
                <a
                  href={VORQIVA_CONFIG.socials.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-[14px] border-2 border-[var(--vq-line)] bg-[var(--vq-card)] hover:border-[var(--vq-brand)] flex flex-col items-center justify-center text-center gap-1.5 transition-colors"
                >
                  <Instagram className="h-5 w-5 text-[var(--vq-ink)]" aria-hidden="true" />
                  <span className="text-xs font-bold text-[var(--vq-ink)]">Instagram</span>
                </a>

                <a
                  href={VORQIVA_CONFIG.socials.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-[14px] border-2 border-[var(--vq-line)] bg-[var(--vq-card)] hover:border-[var(--vq-brand)] flex flex-col items-center justify-center text-center gap-1.5 transition-colors"
                >
                  <Music2 className="h-5 w-5 text-[var(--vq-ink)]" aria-hidden="true" />
                  <span className="text-xs font-bold text-[var(--vq-ink)]">TikTok</span>
                </a>

                <a
                  href={VORQIVA_CONFIG.socials.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-[14px] border-2 border-[var(--vq-line)] bg-[var(--vq-card)] hover:border-[var(--vq-brand)] flex flex-col items-center justify-center text-center gap-1.5 transition-colors"
                >
                  <Facebook className="h-5 w-5 text-[var(--vq-ink)]" aria-hidden="true" />
                  <span className="text-xs font-bold text-[var(--vq-ink)]">Facebook</span>
                </a>
              </div>

              <div className="rounded-[14px] border-2 border-[var(--vq-line)] bg-[var(--vq-card)] p-5 space-y-2.5">
                <h3 className="font-[var(--font-display)] text-base font-extrabold text-[var(--vq-ink)]">
                  Ready to pick your website?
                </h3>
                <p className="text-sm text-[var(--vq-mute)]">
                  Choose any open design and receive your live preview link within 1 hour.
                </p>
                <Link
                  href="/book"
                  className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-sm font-bold hover:opacity-95 transition-opacity"
                >
                  Book my design
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <FooterSection />
    </div>
  );
}
