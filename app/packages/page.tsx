import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { FooterSection } from '@/components/FooterSection';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';
import { calculateSavings, formatCurrency } from '@/lib/vorqiva-logic';

export const metadata: Metadata = {
  title: 'Website Packages & Pricing | VORQIVA',
  description:
    'Pick a package that fits your business with our Christmas discount: Budget Friendly ($349, full $500), Value for Money ($699, full $900), or Top Tier ($1,199, full $1,500). Every design is sold only once.',
};

export default function PackagesPage() {
  return (
    <div className="min-h-screen bg-[var(--vq-bg)] text-[var(--vq-ink)] flex flex-col">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6 space-y-8">
          <div>
            <p className="font-[var(--font-display)] text-xs font-bold tracking-[0.08em] uppercase text-[var(--vq-brand)] mb-1.5">
              Packages · Christmas Discount
            </p>
            <h1 className="font-[var(--font-display)] text-[clamp(1.75rem,4.5vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[var(--vq-ink)] [text-wrap:balance]">
              Simple pricing for local business websites
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[var(--vq-mute)] max-w-2xl">
              Every design is sold only once and tailored with your business name, phone number,
              and service details within 1 hour. Compare full rates and our limited-time Christmas
              discount below.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {VORQIVA_CONFIG.tierOrder.map((tierId) => {
              const tier = VORQIVA_CONFIG.tiers[tierId];
              const savings = calculateSavings(tier.regularPrice, tier.salePrice);
              const isValue = tierId === 'value';

              return (
                <div
                  key={tierId}
                  className={`rounded-[16px] bg-[var(--vq-card)] p-5 sm:p-6 flex flex-col justify-between border-2 ${
                    isValue ? 'border-[var(--vq-brand)]' : 'border-[var(--vq-line)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h2 className="font-[var(--font-display)] text-lg font-extrabold text-[var(--vq-ink)]">
                        {tier.label}
                      </h2>
                      <span className="text-xs font-bold text-[var(--vq-ok)] tabular-nums">
                        Save ${savings}
                      </span>
                    </div>

                    <p className="text-sm text-[var(--vq-mute)] mb-4">{tier.summary}</p>

                    <div className="flex flex-wrap items-baseline gap-2.5 pb-4 border-b border-[var(--vq-line)]">
                      <span className="font-[var(--font-display)] text-3xl font-extrabold text-[var(--vq-brand)] tabular-nums">
                        {formatCurrency(tier.salePrice)}
                      </span>
                      <span className="text-base font-semibold text-[var(--vq-lock)] line-through tabular-nums">
                        {formatCurrency(tier.regularPrice)}
                      </span>
                      <span className="text-xs font-bold text-[var(--vq-ok)]">
                        Christmas Discount
                      </span>
                    </div>

                    <p className="py-3 text-xs font-semibold text-[var(--vq-ink)] border-b border-[var(--vq-line)]">
                      {tier.carePlan}
                    </p>

                    <ul className="py-4 space-y-2.5 text-xs sm:text-sm text-[var(--vq-mute)]">
                      <li className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-[var(--vq-ok)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>Custom name, phone &amp; service areas</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-[var(--vq-ok)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>Mobile-ready tap-to-call layout</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-[var(--vq-ok)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>Live site preview link in 1 hour</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-[var(--vq-ok)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>Sold once — locked after booking</span>
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[var(--vq-line)]">
                    <Link
                      href={`/book?tier=${tierId}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-sm font-bold hover:opacity-95 transition-opacity"
                    >
                      <span>Select {tier.label}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    <Link
                      href={`/samples?tier=${tierId}`}
                      className="w-full inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-[10px] border-2 border-[var(--vq-line)] text-xs font-bold text-[var(--vq-ink)] hover:border-[var(--vq-brand)] transition-colors"
                    >
                      Browse {tier.label} designs
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <section className="rounded-[14px] border-2 border-dashed border-[var(--vq-line)] bg-[var(--vq-card)] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-[var(--font-display)] text-lg font-extrabold text-[var(--vq-ink)]">
                Need something different?
              </h2>
              <p className="text-sm text-[var(--vq-mute)] mt-0.5">
                We also build custom professional business website packages.
              </p>
            </div>
            <Link
              href="/book?tier=custom"
              className="min-h-[42px] inline-flex items-center justify-center px-5 py-2.5 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-sm font-bold whitespace-nowrap shrink-0"
            >
              Ask for a custom package
            </Link>
          </section>
        </div>
      </main>

      <FooterSection />
    </div>
  );
}
