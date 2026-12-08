import React from 'react';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';

export function HeroSection() {
  return (
    <section className="pt-8 pb-4 sm:pt-10 sm:pb-6">
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6">
        <p className="font-[var(--font-display)] text-xs font-bold tracking-[0.08em] uppercase text-[var(--vq-brand)] mb-1.5">
          {VORQIVA_CONFIG.brand} · Christmas Discount
        </p>

        <h1 className="font-[var(--font-display)] text-[clamp(1.75rem,5vw,2.5rem)] font-extrabold leading-[1.14] tracking-[-0.025em] text-[var(--vq-ink)] [text-wrap:balance] max-w-2xl">
          See how your business website will look
        </h1>

        <p className="mt-2.5 text-sm sm:text-base text-[var(--vq-mute)] max-w-2xl leading-relaxed">
          Pick a design you like. Your live website link is sent to you within 1 hour. Every
          design is sold only once, so booked ones are locked.
        </p>

        <ol className="mt-4 flex flex-wrap gap-2 text-xs sm:text-[13px] font-semibold text-[var(--vq-ink)]">
          <li className="rounded-[8px] bg-[var(--vq-soft)] px-3 py-1.5">1. Pick a design</li>
          <li className="rounded-[8px] bg-[var(--vq-soft)] px-3 py-1.5">2. Enter your info</li>
          <li className="rounded-[8px] bg-[var(--vq-soft)] px-3 py-1.5">3. Get your site in 1 hour</li>
        </ol>
      </div>
    </section>
  );
}
