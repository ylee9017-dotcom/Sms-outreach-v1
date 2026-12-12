'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Facebook,
  Globe,
  Instagram,
  Mail,
  Moon,
  Music2,
  Phone,
  Sun,
} from 'lucide-react';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';
import { BrandMark } from './BrandMark';

const PRIMARY_ICON_CLASS =
  'inline-flex items-center justify-center w-11 h-11 rounded-[10px] border border-[var(--vq-brand)]/35 bg-[var(--vq-soft)] text-[var(--vq-brand)] hover:bg-[var(--vq-brand)] hover:text-[var(--vq-brand-ink)] active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vq-brand)]';

const SECONDARY_ICON_CLASS =
  'inline-flex items-center justify-center w-11 h-11 rounded-[10px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-mute)] hover:text-[var(--vq-ink)] hover:border-[var(--vq-brand)] active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vq-brand)]';

const FOOTER_PAGES = [
  { label: 'Home', href: '/' },
  { label: 'Packages', href: '/packages' },
  { label: 'Samples', href: '/samples' },
  { label: 'Book Demo', href: '/book' },
  { label: 'Bookings', href: '/bookings' },
  { label: 'Contact', href: '/contact' },
];

function subscribeTheme(callback: () => void) {
  if (typeof document === 'undefined') return () => {};
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

function getThemeSnapshot() {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
}

function getServerThemeSnapshot() {
  return false;
}

function subscribeNoop() {
  return () => {};
}

function getTrue() {
  return true;
}

function getFalse() {
  return false;
}

export function FooterSection() {
  const isDark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  const isMounted = useSyncExternalStore(subscribeNoop, getTrue, getFalse);

  function toggleTheme() {
    document.documentElement.classList.toggle('dark', !isDark);
  }

  return (
    <footer
      id="contact"
      className="border-t border-[var(--vq-line)] bg-[var(--vq-card)] text-[var(--vq-ink)] pb-20 sm:pb-24"
    >
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 pt-10 sm:pt-12 pb-6 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-[var(--font-display)] text-base font-extrabold tracking-[0.14em] uppercase text-[var(--vq-ink)] whitespace-nowrap"
            >
              <BrandMark className="h-5 w-7 shrink-0" idPrefix="footer" />
              <span>{VORQIVA_CONFIG.brand}</span>
            </Link>

            <p className="text-sm text-[var(--vq-mute)] leading-relaxed max-w-sm">
              {VORQIVA_CONFIG.tagline} Websites crafted for local service businesses—preview your
              site live before you pay.
            </p>

            <div className="pt-1 flex items-center gap-3">
              <Link
                href="/book"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--vq-brand)] hover:underline whitespace-nowrap"
              >
                <span>Schedule a live demo</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              <span className="h-3.5 w-px bg-[var(--vq-line)]" aria-hidden="true" />

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--vq-mute)] hover:text-[var(--vq-ink)] transition-colors whitespace-nowrap py-1"
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
              </button>
            </div>
          </div>

          {/* Pages Navigation Column */}
          <div className="md:col-span-3 space-y-3">
            <h2 className="font-[var(--font-display)] text-xs font-bold text-[var(--vq-ink)] tracking-wide">
              Explore
            </h2>
            <nav aria-label="Footer navigation" className="grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-2 text-sm text-[var(--vq-mute)]">
              {FOOTER_PAGES.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="hover:text-[var(--vq-brand)] transition-colors w-fit whitespace-nowrap"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Primary & Secondary Icon Links Column */}
          <div className="md:col-span-4 space-y-4">
            <div className="space-y-2">
              <h2 className="font-[var(--font-display)] text-xs font-bold text-[var(--vq-ink)] tracking-wide">
                Primary links
              </h2>
              <div className="flex items-center gap-2.5" role="group" aria-label="Primary links">
                <a
                  href={`mailto:${VORQIVA_CONFIG.email}`}
                  aria-label={`Email ${VORQIVA_CONFIG.email}`}
                  title={`Email: ${VORQIVA_CONFIG.email}`}
                  className={PRIMARY_ICON_CLASS}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href={VORQIVA_CONFIG.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Website"
                  title={`Website: ${VORQIVA_CONFIG.website}`}
                  className={PRIMARY_ICON_CLASS}
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href={VORQIVA_CONFIG.phoneHref}
                  aria-label={`Call ${VORQIVA_CONFIG.phoneDisplay}`}
                  title={`Call: ${VORQIVA_CONFIG.phoneDisplay}`}
                  className={PRIMARY_ICON_CLASS}
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-[var(--font-display)] text-xs font-bold text-[var(--vq-mute)] tracking-wide">
                Socials
              </h2>
              <div className="flex items-center gap-2.5" role="group" aria-label="Secondary links">
                <a
                  href={VORQIVA_CONFIG.socials.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  title={`Instagram: ${VORQIVA_CONFIG.socials.instagramHandle}`}
                  className={SECONDARY_ICON_CLASS}
                >
                  <Instagram className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href={VORQIVA_CONFIG.socials.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  title={`TikTok: ${VORQIVA_CONFIG.socials.tiktokHandle}`}
                  className={SECONDARY_ICON_CLASS}
                >
                  <Music2 className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href={VORQIVA_CONFIG.socials.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={VORQIVA_CONFIG.socials.facebookLabel}
                  title={VORQIVA_CONFIG.socials.facebookLabel}
                  className={SECONDARY_ICON_CLASS}
                >
                  <Facebook className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Hairline Legal Bar */}
        <div className="border-t border-[var(--vq-line)] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--vq-mute)]">
          <p>
            &copy; {isMounted ? new Date().getFullYear() : 2026} {VORQIVA_CONFIG.brand}. All rights reserved.
          </p>
          <p>Fresh custom builds · Never sold twice</p>
        </div>
      </div>
    </footer>
  );
}
