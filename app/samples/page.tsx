import React from 'react';
import { randomInt } from 'node:crypto';
import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { DesignTierPicker } from '@/components/DesignTierPicker';
import { FooterSection } from '@/components/FooterSection';
import type { TierId } from '@/lib/vorqiva-config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Design Samples & Previews | VORQIVA',
  description:
    'Preview open website designs across Budget Friendly, Value for Money, and Top Tier packages. Every design is sold only once.',
};

export default async function SamplesPage({
  searchParams,
}: {
  searchParams: Promise<{ tier?: string }>;
}) {
  const params = await searchParams;
  const rawTier = params?.tier;
  const initialTier: TierId | undefined =
    rawTier && ['budget', 'value', 'top'].includes(rawTier) ? (rawTier as TierId) : undefined;
  const seed = randomInt(1, 1_000_000);

  return (
    <div className="min-h-screen bg-[var(--vq-bg)] text-[var(--vq-ink)] flex flex-col">
      <Navbar />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-slate-700/50 bg-[#111c35] text-white">
          <div aria-hidden="true" className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(ellipse at 85% 10%, #385dcc 0%, transparent 50%), linear-gradient(115deg, transparent 55%, #20365d 100%)' }} />
          <div className="relative mx-auto max-w-[1200px] px-4 sm:px-8 py-9 sm:py-14">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-200">VORQIVA · Website collection</p>
            <h1 className="mt-2 font-[var(--font-display)] text-3xl sm:text-5xl font-bold leading-tight tracking-[-0.045em]">Explore website designs</h1>
            <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
              Compare available designs across three packages. Preview a site, select your favorite, and schedule a walkthrough.
            </p>
          </div>
        </section>
        <DesignTierPicker initialTier={initialTier} showInlineForm={true} seed={seed} />
      </main>

      <FooterSection />
    </div>
  );
}
