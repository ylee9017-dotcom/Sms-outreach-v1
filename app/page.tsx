import React from 'react';
import { HeroSection } from '@/components/HeroSection';
import { TierShowcase } from '@/components/TierShowcase';
import { FooterSection } from '@/components/FooterSection';

export default function HomePage() {
  return (
    <main className="min-h-screen w-full overflow-x-hidden">
      <HeroSection />
      <TierShowcase />
      <FooterSection />
    </main>
  );
}
