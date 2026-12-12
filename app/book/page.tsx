import React from 'react';
import { randomInt } from 'node:crypto';
import type { Metadata } from 'next';
import { BookPageClient } from '@/components/BookPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Book Your Website Demo | VORQIVA',
  description:
    'Pick a package and open website design, choose a 15-minute live demo slot, and receive your tailored preview link within 1 hour.',
};

export default function BookingPage() {
  const seed = randomInt(1, 1_000_000);
  return <BookPageClient seed={seed} />;
}
