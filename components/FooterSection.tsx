import React from 'react';
import { Facebook, Globe, Instagram, Mail, Music2, Phone } from 'lucide-react';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';
import { BrandMark } from './BrandMark';

const ICON_LINK_CLASS =
  'inline-flex items-center justify-center w-11 h-11 rounded-[9px] border border-[#4c77ba]/25 bg-gradient-to-br from-[#214180]/25 to-[#10253b]/10 text-[#7ab8f9] hover:border-[#71b8ff]/60 hover:text-white active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff]';

export function FooterSection() {
  return (
    <footer
      id="contact"
      className="border-t border-white/[0.06] bg-[#050816] pb-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-9 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-5 w-7 shrink-0" />
              <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-[0.16em] uppercase text-white">
                {VORQIVA_CONFIG.brand}
              </span>
            </div>
            <p className="text-sm text-[#8c9ab3]">
              Paid work only starts after you review and approve your preview.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={VORQIVA_CONFIG.phoneHref}
              aria-label={`Call ${VORQIVA_CONFIG.phoneDisplay}`}
              title={VORQIVA_CONFIG.phoneDisplay}
              className={ICON_LINK_CLASS}
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
            </a>

            <a
              href={`mailto:${VORQIVA_CONFIG.email}`}
              aria-label={`Email ${VORQIVA_CONFIG.email}`}
              title={VORQIVA_CONFIG.email}
              className={ICON_LINK_CLASS}
            >
              <Mail className="h-5 w-5" aria-hidden="true" />
            </a>

            <a
              href={VORQIVA_CONFIG.website}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Website"
              title="Website"
              className={ICON_LINK_CLASS}
            >
              <Globe className="h-5 w-5" aria-hidden="true" />
            </a>

            <a
              href={VORQIVA_CONFIG.socials.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              title="Instagram"
              className={ICON_LINK_CLASS}
            >
              <Instagram className="h-5 w-5" aria-hidden="true" />
            </a>

            <a
              href={VORQIVA_CONFIG.socials.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              title="TikTok"
              className={ICON_LINK_CLASS}
            >
              <Music2 className="h-5 w-5" aria-hidden="true" />
            </a>

            <a
              href={VORQIVA_CONFIG.socials.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={VORQIVA_CONFIG.socials.facebookLabel}
              title={VORQIVA_CONFIG.socials.facebookLabel}
              className={ICON_LINK_CLASS}
            >
              <Facebook className="h-5 w-5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="pt-5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#667591]">
          <span>&copy; {new Date().getFullYear()} {VORQIVA_CONFIG.brand}. All rights reserved.</span>
          <span className="tracking-[0.14em] uppercase text-[9px]">Think Digital. Grow Bigger.</span>
        </div>
      </div>
    </footer>
  );
}

