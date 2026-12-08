import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { FooterSection } from '@/components/FooterSection';
import { BookingsAdminClient } from '@/components/BookingsAdminClient';

export const metadata: Metadata = {
  title: 'Manage Bookings | VORQIVA',
  description:
    'Owner booking inbox and demo schedule manager for VORQIVA.',
};

export default function BookingsDashboardPage() {
  return (
    <div className="min-h-screen bg-[var(--vq-bg)] text-[var(--vq-ink)] flex flex-col">
      <Navbar />

      <main className="flex-1 py-8 sm:py-10">
        <div className="mx-auto max-w-[1040px] px-4 sm:px-6 space-y-6">
          <div>
            <p className="font-[var(--font-display)] text-xs font-bold tracking-[0.08em] uppercase text-[var(--vq-brand)] mb-1.5">
              Booking System
            </p>
            <h1 className="font-[var(--font-display)] text-[clamp(1.75rem,4.5vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[var(--vq-ink)] [text-wrap:balance]">
              Scheduled demos &amp; email alerts
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[var(--vq-mute)] max-w-2xl">
              Review incoming demo bookings, confirm or free time slots, and manage email alerts.
            </p>
          </div>

          <BookingsAdminClient />
        </div>
      </main>

      <FooterSection />
    </div>
  );
}
