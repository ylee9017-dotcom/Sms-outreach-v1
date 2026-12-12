'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';
import { BrandMark } from './BrandMark';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Packages', href: '/packages' },
  { label: 'Samples', href: '/samples' },
  { label: 'Bookings', href: '/bookings' },
  { label: 'Contact', href: '/contact' },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--vq-line)] bg-[var(--vq-card)]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-[var(--font-display)] text-base sm:text-lg font-extrabold tracking-[0.14em] uppercase text-[var(--vq-ink)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vq-brand)]"
        >
          <BrandMark className="h-5 w-7 shrink-0" idPrefix="nav" />
          <span>{VORQIVA_CONFIG.brand}</span>
        </Link>

        {/* Zone 2: Clean single-line text nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-5 text-xs font-semibold">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  active
                    ? 'text-[var(--vq-brand)] border-[var(--vq-brand)]'
                    : 'text-[var(--vq-mute)] border-transparent hover:text-[var(--vq-ink)]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/book"
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-xs font-bold hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vq-brand)]"
          >
            <span>Book Demo</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen ? (
        <div className="md:hidden border-t border-[var(--vq-line)] bg-[var(--vq-card)] px-4 py-3 space-y-1">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-[8px] text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--vq-soft)] text-[var(--vq-brand)]'
                    : 'text-[var(--vq-ink)] hover:bg-[var(--vq-bg)]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      ) : null}
    </header>
  );
}
