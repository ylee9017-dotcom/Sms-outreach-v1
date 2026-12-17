'use client';

import React from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { trackVorqivaEvent } from '@/lib/vorqiva-analytics';

const SOLD_PROJECTS = [
  {
    id: 'als-hospitality',
    name: 'ALS Hospitality Services',
    category: 'Hospitality website',
    url: 'https://als-hospitality-services1.vercel.app/',
    mark: 'ALS',
    tone: 'from-[#16283b] via-[#24384a] to-[#916b3c]',
  },
  {
    id: 'fg-towing',
    name: 'FG Towing',
    category: 'Towing website',
    url: 'https://fg-towing.vercel.app/',
    mark: 'FG',
    tone: 'from-[#102b45] via-[#164b70] to-[#397eaa]',
  },
  {
    id: 'znt-towing',
    name: 'ZNT Towing',
    category: 'Towing & roadside website',
    url: 'https://znt-towing-igkv.vercel.app/',
    mark: 'ZNT',
    tone: 'from-[#142a27] via-[#1c5147] to-[#a47a37]',
  },
  {
    id: '247-roadside',
    name: '24/7/365 Roadside Service',
    category: 'Roadside assistance website',
    url: 'https://24-7-365-roadside-service.vercel.app/',
    mark: '24/7',
    tone: 'from-[#1c2634] via-[#354050] to-[#a85b17]',
  },
] as const;

export function SoldProjectsSection({ compact = false }: { compact?: boolean }) {
  return (
    <section
      aria-labelledby="sold-projects-heading"
      className={`mx-auto w-full max-w-[1040px] px-4 sm:px-6 ${compact ? 'py-1' : 'py-3 sm:py-5'}`}
    >
      <div className="rounded-[18px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-3.5 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2.5 mb-4">
          <div>
            <p className="font-[var(--font-display)] text-[10px] sm:text-xs font-extrabold tracking-[0.12em] uppercase text-[var(--vq-brand)] mb-1">
              Recently sold · Live portfolio
            </p>
            <h2
              id="sold-projects-heading"
              className="font-[var(--font-display)] text-lg sm:text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--vq-ink)]"
            >
              Websites businesses have already claimed.
            </h2>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[var(--vq-mute)] max-w-2xl">
              Explore four completed projects. Each one is sold; your website will be made for your own business.
            </p>
          </div>
          <span className="inline-flex self-start sm:self-auto items-center gap-1.5 rounded-full border border-[var(--vq-line)] bg-[var(--vq-bg)] px-2.5 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide text-[var(--vq-mute)] whitespace-nowrap">
            4 SOLD PROJECTS
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {SOLD_PROJECTS.map((project) => (
            <a
              key={project.id}
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackVorqivaEvent('sold_project_click', {
                  projectId: project.id,
                  industry: project.category,
                })
              }
              aria-label={`View the completed ${project.name} website in a new tab`}
              className="group min-w-0 overflow-hidden rounded-[13px] border border-[var(--vq-line)] bg-[var(--vq-bg)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--vq-brand)]/60 hover:shadow-[0_8px_24px_rgba(25,42,90,0.10)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vq-brand)]"
            >
              <div className={`relative min-h-[102px] sm:min-h-[124px] overflow-hidden bg-gradient-to-br ${project.tone} px-3 py-2.5 sm:px-3.5 sm:py-3`}>
                <div className="relative z-10 flex items-center justify-between gap-1">
                  <span className="text-[8px] sm:text-[9px] font-bold tracking-[0.13em] text-white/75 uppercase">
                    VORQIVA PROJECT
                  </span>
                  <span className="rounded-full border border-white/25 bg-black/15 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-extrabold tracking-wide text-white">
                    SOLD
                  </span>
                </div>
                <div className="relative z-10 mt-4 sm:mt-5 flex items-end justify-between gap-2">
                  <span className="font-[var(--font-display)] text-[25px] sm:text-[30px] font-extrabold leading-none tracking-[-0.05em] text-white drop-shadow-sm">
                    {project.mark}
                  </span>
                  <span aria-hidden="true" className="text-[9px] font-semibold tracking-[0.1em] text-white/65 uppercase">
                    Live site
                  </span>
                </div>
                <div aria-hidden="true" className="absolute -right-5 -bottom-9 h-24 w-24 rounded-full border border-white/15" />
                <div aria-hidden="true" className="absolute -right-1 -bottom-6 h-16 w-16 rounded-full border border-white/15" />
              </div>

              <div className="p-2.5 sm:p-3">
                <h3 className="min-h-[2.25rem] text-xs sm:text-sm font-extrabold leading-snug text-[var(--vq-ink)] group-hover:text-[var(--vq-brand)]">
                  {project.name}
                </h3>
                <p className="mt-0.5 min-h-[1rem] text-[10px] sm:text-[11px] leading-snug text-[var(--vq-mute)]">
                  {project.category}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold text-[var(--vq-brand)]">
                  View live website <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>
            </a>
          ))}
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-[var(--vq-line)] pt-3">
          <p className="text-[11px] sm:text-xs leading-relaxed text-[var(--vq-mute)]">
            Sold examples are shown as previous work, not as designs available to claim.
          </p>
          <a
            href="#tiers"
            className="inline-flex min-h-[36px] items-center gap-1.5 self-start sm:self-auto rounded-[9px] bg-[var(--vq-brand)] px-3 py-2 text-[11px] sm:text-xs font-bold text-[var(--vq-brand-ink)] transition-opacity hover:opacity-90"
          >
            Browse available designs <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
