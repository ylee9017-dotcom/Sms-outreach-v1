'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Facebook, Globe, Instagram, Mail, Moon, Music2, Phone, Sun } from 'lucide-react';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';

const PRIMARY_ICON_CLASS =
  'inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-[var(--vq-brand)]/35 bg-[var(--vq-soft)] text-[var(--vq-brand)] hover:bg-[var(--vq-brand)] hover:text-[var(--vq-brand-ink)] active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vq-brand)]';

const SECONDARY_ICON_CLASS =
  'inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-mute)] hover:text-[var(--vq-ink)] hover:border-[var(--vq-brand)] active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vq-brand)]';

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

export function FooterSection() {
  const isDark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);

  function toggleTheme() {
    document.documentElement.classList.toggle('dark', !isDark);
  }

  return (
    <footer
      id="contact"
      className="border-t border-[var(--vq-line)] bg-[var(--vq-card)] pb-24"
    >
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 py-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--vq-ink)]">
              &copy; {new Date().getFullYear()} {VORQIVA_CONFIG.brand}. Websites for local businesses.
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--vq-mute)]">
              <Link href="/" className="hover:text-[var(--vq-ink)] transition-colors">
                Home
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/packages" className="hover:text-[var(--vq-ink)] transition-colors">
                Packages
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/samples" className="hover:text-[var(--vq-ink)] transition-colors">
                Samples
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/book" className="hover:text-[var(--vq-ink)] transition-colors">
                Book Demo
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/bookings" className="hover:text-[var(--vq-ink)] transition-colors">
                Manage
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/contact" className="hover:text-[var(--vq-ink)] transition-colors">
                Contact
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Primary links: email, website, phone (icon-only) */}
            <div className="flex items-center gap-2" role="group" aria-label="Primary links">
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

            <span className="hidden sm:inline-block h-6 w-px bg-[var(--vq-line)]" aria-hidden="true" />

            {/* Secondary links: Instagram, TikTok, Facebook (icon-only) */}
            <div className="flex items-center gap-2" role="group" aria-label="Secondary links">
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

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Light theme' : 'Dark theme'}
              className={SECONDARY_ICON_CLASS}
            >
              {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
