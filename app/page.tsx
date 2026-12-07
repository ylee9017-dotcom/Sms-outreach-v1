import React from 'react';
import { Navbar } from '@/components/Navbar';
import { HeroSection } from '@/components/HeroSection';
import { DesignTierPicker } from '@/components/DesignTierPicker';
import { FooterSection } from '@/components/FooterSection';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--vq-bg)] text-[var(--vq-ink)] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <DesignTierPicker showInlineForm={true} />
      </main>
      <FooterSection />
    </div>
  );
}
