import React from 'react';
import { randomInt } from 'node:crypto';
import { Navbar } from '@/components/Navbar';
import { HeroSection } from '@/components/HeroSection';
import { SoldProjectsSection } from '@/components/SoldProjectsSection';
import { DesignTierPicker } from '@/components/DesignTierPicker';
import { FooterSection } from '@/components/FooterSection';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const seed = randomInt(1, 1_000_000);

  return (
    <div className="min-h-screen bg-[var(--vq-bg)] text-[var(--vq-ink)] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <SoldProjectsSection />
        <DesignTierPicker showInlineForm={true} seed={seed} />
      </main>
      <FooterSection />
    </div>
  );
}
