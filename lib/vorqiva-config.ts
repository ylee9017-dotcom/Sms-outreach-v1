export type TierId = 'budget' | 'value' | 'top';

export interface TierConfig {
  id: TierId;
  label: string;
  regularPrice: number;
  salePrice: number;
  carePlan: string;
  summary: string;
}

export interface SampleSite {
  id: string;
  rank: number;
  name: string;
  colors: [string, string, string];
  url: string;
  tier: TierId;
  locked: boolean;
  iframeBlocked?: boolean;
  tagline: string;
  highlights: string[];
}

export interface AgencyConfig {
  brand: string;
  tagline: string;
  website: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  socials: {
    instagramHandle: string;
    instagramUrl: string;
    tiktokHandle: string;
    tiktokUrl: string;
    facebookLabel: string;
    facebookUrl: string;
  };
  saleEndDate: string; // Leave blank "" to hide the end-date notice
  webhookEndpoint: string; // Replace with your Formspree / Make / Zapier / API webhook URL
  smsConfirmationEndpoint: string; // Optional hook for one-way confirmation SMS
  tiers: Record<TierId, TierConfig>;
  tierOrder: TierId[];
  sites: SampleSite[];
}

export const VORQIVA_CONFIG: AgencyConfig = {
  brand: 'VORQIVA',
  tagline: 'Think Digital. Grow Bigger.',
  website: 'https://vorqiva.gardentiger1.chatgpt.site/',
  phoneDisplay: '+1 (909) 515-7207',
  phoneHref: 'tel:+19095157207',
  email: 'graysonjames.roi@gmail.com',
  socials: {
    instagramHandle: 'vorq.iva',
    instagramUrl: 'https://instagram.com/vorq.iva',
    tiktokHandle: '@vorq.iva',
    tiktokUrl: 'https://tiktok.com/@vorq.iva',
    facebookLabel: 'Facebook',
    facebookUrl: 'https://www.facebook.com/share/1Vfy5Ca86w/',
  },
  saleEndDate: '',
  webhookEndpoint: '/api/claim',
  smsConfirmationEndpoint: '',
  tierOrder: ['budget', 'value', 'top'],
  tiers: {
    budget: {
      id: 'budget',
      label: 'Budget Friendly',
      regularPrice: 500,
      salePrice: 349,
      carePlan: 'Includes $25/mo care plan — hosting, SSL, uptime & text updates',
      summary: 'A clean, fast, mobile-ready site to get you online.',
    },
    value: {
      id: 'value',
      label: 'Value for Money',
      regularPrice: 900,
      salePrice: 699,
      carePlan: 'Includes $40/mo care plan — hosting, SSL, priority edits & call tracking',
      summary: 'More pages, a stronger design, built to bring in calls.',
    },
    top: {
      id: 'top',
      label: 'Top Tier',
      regularPrice: 1500,
      salePrice: 1199,
      carePlan: 'Includes $75/mo care plan — first month free, priority support & edits',
      summary: 'Our premium build with the most polished, high-end look.',
    },
  },
  sites: [
    {
      id: 'brooklyn-roadside',
      rank: 1,
      name: 'Slate & Neon Lime Split',
      colors: ['#101D27', '#D9FF75', '#F3F1E9'],
      url: 'https://brooklyn-roadside-site.vercel.app',
      tier: 'top',
      locked: false,
      iframeBlocked: true,
      tagline: 'Charcoal & neon-lime two-column layout with custom roadside vector truck.',
      highlights: ['Multi-page nav structure', 'High-contrast lime CTAs', 'Opens live in new tab'],
    },
    {
      id: 'pinnacle-towing',
      rank: 2,
      name: 'Forest & Gold Editorial',
      colors: ['#0B1D14', '#B68B3A', '#F7F4EC'],
      url: 'https://pinnacle-towing-premium-portal.vercel.app',
      tier: 'top',
      locked: false,
      tagline: 'Editorial dark-forest & gold hero with dual mobile emergency call & estimate bar.',
      highlights: ['Editorial serif contrast', 'Sticky mobile dual CTA', '4-stat dispatch proof strip'],
    },
    {
      id: 'united-state-towing',
      rank: 3,
      name: 'Highway Yellow & Asphalt',
      colors: ['#0D1117', '#FFD60A', '#FF5B14'],
      url: 'https://united-state-towing-pro1.vercel.app',
      tier: 'top',
      locked: false,
      tagline: 'High-contrast highway signage style with SMS location button & rescue wizard.',
      highlights: ['Text My Location CTA', '3-button mobile sticky bar', 'Interactive help wizard'],
    },
    {
      id: 'ironbridge-recovery',
      rank: 4,
      name: 'Obsidian & Amber Modern',
      colors: ['#0B0D10', '#F99C00', '#F4F5F7'],
      url: 'https://ironbridge-recovery.vercel.app',
      tier: 'value',
      locked: false,
      tagline: 'Twilight flatbed hero with vehicle-class selector (Sedan, EV/AWD, Exotic, Heavy).',
      highlights: ['87 ms load time', 'Vehicle-type dispatch tabs', 'Fleet capacity KPI bar'],
    },
    {
      id: 'apex-towing',
      rank: 5,
      name: 'Bright Sky & Cobalt',
      colors: ['#F4F5FB', '#536BFA', '#D9F3FF'],
      url: 'https://apex-towing-site.vercel.app',
      tier: 'value',
      locked: false,
      tagline: 'Bright modern layout with custom tow vector art and 8 clickable phone links.',
      highlights: ['8 tap-to-call links', 'Mobile sticky call banner', 'Clear 24/7 response cues'],
    },
    {
      id: 'ironclad-towing',
      rank: 6,
      name: 'Navy & White Classic',
      colors: ['#0C1B33', '#2563EB', '#F5F6F8'],
      url: 'https://ironclad-towing-professional-site.vercel.app',
      tier: 'budget',
      locked: false,
      tagline: 'Traditional trade layout with photo hero, numbered services, and mobile quote bar.',
      highlights: ['116 ms load time', 'Sticky mobile Call + Quote', '5 tap-to-call buttons'],
    },
    {
      id: 'beacon-roadside',
      rank: 7,
      name: 'Midnight & Amber Dark',
      colors: ['#070B12', '#FF9500', '#F8FAFC'],
      url: 'https://beacon-roadside.vercel.app',
      tier: 'budget',
      locked: false,
      tagline: 'Dark highway layout with interactive 10-service dispatch selector & sticky call bar.',
      highlights: ['6 direct tap-to-call triggers', '98 ms load time', 'Callback request form'],
    },
    {
      id: 'starter-247-towing',
      rank: 8,
      name: 'Warm Cream & Gold Split',
      colors: ['#F5F3EE', '#B6822A', '#161719'],
      url: 'https://business-name-247-towing-roadside-a.vercel.app',
      tier: 'budget',
      locked: false,
      tagline: 'Warm cream split-hero template ready for your business name, city, and phone.',
      highlights: ['94 ms load time', 'Sticky mobile call bar', 'Clean 4-stat trust bar'],
    },
    {
      id: 'roadside-rescue',
      rank: 9,
      name: 'Charcoal, Gold & Red Dispatch',
      colors: ['#0D0F12', '#F5A623', '#E53935'],
      url: 'https://roadside-rescue-landing-page-nine.vercel.app',
      tier: 'budget',
      locked: false,
      tagline: 'Dark metro roadside hero with instant GPS dispatch request card and emergency call bar.',
      highlights: ['Direct GPS dispatch form', 'Emergency call bar', 'Trust & rating proof strip'],
    },
  ],
};
