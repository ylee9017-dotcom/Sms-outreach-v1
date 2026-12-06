import React from 'react';
import { ArrowUpRight, Megaphone, Search, Target, TrendingUp } from 'lucide-react';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';
import { calculateSavings } from '@/lib/vorqiva-logic';
import { BrandMark } from './BrandMark';

export function HeroSection() {
  const maxSavings = Math.max(
    ...VORQIVA_CONFIG.tierOrder.map((id) =>
      calculateSavings(
        VORQIVA_CONFIG.tiers[id].regularPrice,
        VORQIVA_CONFIG.tiers[id].salePrice,
      ),
    ),
  );

  return (
    <>
      <div className="vorqiva-hairline h-[2px] w-full" aria-hidden="true" />

      <div className="bg-[#050816] text-[#9ca5ba] border-b border-white/[0.04]">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-1.5 flex items-center justify-center gap-2 text-[11px] sm:text-xs font-medium tracking-wide text-center">
          <span>
            Christmas Sale ·{' '}
            <strong className="font-semibold text-[#91e4ff]">Save up to ${maxSavings}</strong>
          </span>
          {VORQIVA_CONFIG.saleEndDate ? (
            <>
              <span aria-hidden="true" className="text-[#495777]">·</span>
              <span className="text-[#9ca5ba]">Offer ends {VORQIVA_CONFIG.saleEndDate}</span>
            </>
          ) : null}
        </div>
      </div>

      <header className="md:sticky md:top-0 z-30 bg-[#050816]/85 backdrop-blur-xl border-b border-white/[0.04]">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 h-14 sm:h-[76px] flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-base sm:text-[21px] font-semibold tracking-[0.16em] uppercase text-white font-[var(--font-display)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff]"
          >
            <BrandMark className="h-5 w-7 sm:h-7 sm:w-8 shrink-0" />
            <span>{VORQIVA_CONFIG.brand}</span>
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-[12px] font-medium text-[#aab0c1]"
          >
            <a href="#tiers" className="hover:text-white transition-colors whitespace-nowrap py-2">
              Packages
            </a>
            <a href="#samples" className="hover:text-white transition-colors whitespace-nowrap py-2">
              Samples
            </a>
            <a href="#contact" className="hover:text-white transition-colors whitespace-nowrap py-2">
              Contact
            </a>
          </nav>

          <a
            href="#samples"
            className="inline-flex items-center justify-center min-h-[38px] px-4 py-2 rounded-[5px] bg-white/[0.03] border border-[#495777] text-xs font-medium text-white hover:bg-[#4057e7]/15 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff]"
          >
            Browse samples
          </a>
        </div>
      </header>

      <section
        id="top"
        className="relative overflow-hidden bg-[#050816] text-white"
        style={{
          backgroundImage: 'radial-gradient(ellipse at 75% 40%, #101443 0%, transparent 48%)',
        }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 vorqiva-grid-mask" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[9%] top-20 h-96 w-96 rounded-full bg-[#3732bd]/15 blur-[80px]"
        />

        <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8 pt-6 pb-10 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-10">
            <div className="lg:col-span-7">
              <h1 className="font-[var(--font-display)] text-[1.75rem] sm:text-[clamp(2.35rem,4.1vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.045em] [text-wrap:balance]">
                <span className="block text-white">See here how looks your </span>
                <span className="block vorqiva-gradient-word">
                  professional business website
                </span>
              </h1>

              <p className="mt-3 sm:mt-5 text-[13px] sm:text-[15px] text-[#9ca5ba] leading-[1.75] max-w-[440px]">
                Pick a sample below. Custom link in 1 business hour.
              </p>

              <div className="mt-5 sm:mt-7 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                <a
                  href="#tiers"
                  className="vorqiva-primary-btn w-full sm:w-auto inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3 rounded-[7px] text-white text-xs sm:text-[13px] font-semibold active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff]"
                >
                  <span>See packages</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <p className="text-xs sm:text-[13px] text-[#9ca5ba] text-center sm:text-left">
                  Free preview. No payment. Takes 10 seconds.
                </p>
              </div>

              <div className="hidden sm:flex items-center gap-2.5 mt-7 text-[9px] tracking-[0.18em] text-[#7788a5] uppercase">
                <span className="inline-block w-6 h-[1px] vorqiva-hairline" aria-hidden="true" />
                <span>Your growth. Our mission.</span>
              </div>
            </div>

            {/* Official VORQIVA orbital V sculpture & floating glass tiles */}
            <div
              aria-hidden="true"
              className="hidden lg:flex lg:col-span-5 items-center justify-center relative h-[320px]"
            >
              <div className="absolute top-0 left-6 right-2 flex justify-between text-[8px] tracking-[0.15em] text-[#52627f]">
                <span>VQ / 001</span>
                <span>GROWTH IN MOTION</span>
              </div>

              {/* Tilted orbital rings */}
              <div
                className="absolute w-[390px] h-[230px] rounded-full border border-[#5c64ce]/25"
                style={{
                  transform: 'rotate(-32deg)',
                  boxShadow: '0 -1px 10px rgba(81,94,210,0.09)',
                }}
              >
                <span
                  className="absolute top-7 left-14 h-2 w-2 rounded-full bg-[#91e4ff]"
                  style={{ boxShadow: '0 0 14px #43c8ff' }}
                />
              </div>
              <div
                className="absolute w-[330px] h-[330px] rounded-full border border-[#333b6d]/35"
                style={{ transform: 'rotate(38deg)' }}
              >
                <span
                  className="absolute right-3 top-24 h-1.5 w-1.5 rounded-full bg-[#8764ee]"
                  style={{ boxShadow: '0 0 12px #8764ee' }}
                />
              </div>

              {/* Tilted perspective BrandMark */}
              <div
                style={{
                  transform: 'perspective(600px) rotateY(-18deg) rotate(-7deg)',
                  filter: 'drop-shadow(10px 12px 1px #19328a) drop-shadow(0 0 40px rgba(66,102,223,0.44))',
                }}
              >
                <BrandMark className="h-36 w-52" />
              </div>

              {/* Floating glassmorphic icon tiles */}
              <div
                className="vorqiva-floating-tile vorqiva-float absolute left-4 top-16 w-12 h-12 rounded-[12px] flex items-center justify-center"
                style={{ transform: 'rotate(-12deg)' }}
              >
                <Search className="h-5 w-5 text-[#71b8ff]" />
              </div>
              <div
                className="vorqiva-floating-tile vorqiva-float absolute right-6 top-8 w-12 h-12 rounded-[12px] flex items-center justify-center"
                style={{ transform: 'rotate(12deg)', animationDelay: '-2s' }}
              >
                <TrendingUp className="h-5 w-5 text-[#71b8ff]" />
              </div>
              <div
                className="vorqiva-floating-tile vorqiva-float absolute left-14 bottom-8 w-10 h-10 rounded-[11px] flex items-center justify-center"
                style={{ animationDelay: '-3s' }}
              >
                <Target className="h-4 w-4 text-[#bba2ff]" />
              </div>
              <div
                className="vorqiva-floating-tile vorqiva-float absolute right-8 bottom-12 w-11 h-11 rounded-[11px] flex items-center justify-center"
                style={{ transform: 'rotate(12deg)', animationDelay: '-1s' }}
              >
                <Megaphone className="h-4 w-4 text-[#71b8ff]" />
              </div>
            </div>
          </div>
        </div>

        {/* Official VORQIVA curved planet horizon rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative h-9 sm:h-12 w-full overflow-hidden"
        >
          <div className="vorqiva-planet-horizon absolute -left-[10%] top-3 h-[240px] w-[120%] rounded-[50%]" />
        </div>
      </section>
    </>
  );
}
