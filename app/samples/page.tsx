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

      <main className="flex-1 pt-8">
        <div className="mx-auto max-w-[1040px] px-4 sm:px-6 mb-2">
          <p className="font-[var(--font-display)] text-xs font-bold tracking-[0.08em] uppercase text-[var(--vq-brand)] mb-1.5">
            Live Designs · Christmas Discount
          </p>
          <h1 className="font-[var(--font-display)] text-[clamp(1.75rem,4.5vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[var(--vq-ink)] [text-wrap:balance]">
            Preview &amp; pick your website design
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[var(--vq-mute)] max-w-2xl">
            Open designs are ready to preview live, while booked slots are already claimed. Tap
            Preview to inspect any open design live, or Select to reserve it.
          </p>
        </div>

        <DesignTierPicker initialTier={initialTier} showInlineForm={true} seed={seed} />
      </main>

      <FooterSection />
    </div>
  );
}
