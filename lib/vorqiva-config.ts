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
  saleEndDate: string;
  webhookEndpoint: string;
  smsConfirmationEndpoint: string;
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
      name: 'Brooklyn Roadside Assistance',
      colors: ['#101D27', '#D9FF75', '#F3F1E9'],
      url: 'https://brooklyn-roadside-site.vercel.app/',
      tier: 'top',
      locked: false,
      iframeBlocked: true,
      tagline: 'A premium roadside assistance website concept.',
      highlights: ['Premium website design', 'Roadside assistance focus', 'Open live website'],
    },
    {
      id: 'united-state-towing',
      rank: 2,
      name: 'United State Towing Pro',
      colors: ['#0D1117', '#FFD60A', '#FF5B14'],
      url: 'https://united-state-towing-pro1.vercel.app/',
      tier: 'top',
      locked: false,
      iframeBlocked: true,
      tagline: 'A bold towing and roadside website concept.',
      highlights: ['Premium website design', 'Towing business focus', 'Open live website'],
    },
    {
      id: 'pinnacle-towing',
      rank: 3,
      name: 'Pinnacle Towing',
      colors: ['#0B1D14', '#B68B3A', '#F7F4EC'],
      url: 'https://pinnacle-towing-premium-portal.vercel.app/',
      tier: 'top',
      locked: false,
      tagline: 'A premium towing website concept with an editorial visual style.',
      highlights: ['Premium website design', 'Towing business focus', 'Open live website'],
    },
    {
      id: 'roadside-assistance-agency',
      rank: 1,
      name: 'Roadside Assistance Agency',
      colors: ['#102A43', '#36B3A8', '#F4F7FA'],
      url: 'https://roadside-assistance-agency-site-wg3yjg5ib-ylee9017-9791.vercel.app/',
      tier: 'value',
      locked: false,
      iframeBlocked: true,
      tagline: 'A modern roadside assistance website concept.',
      highlights: ['Value package sample', 'Roadside assistance focus', 'Open live website'],
    },
    {
      id: 'united-state-control-room',
      rank: 2,
      name: 'United State Control Room',
      colors: ['#111827', '#38BDF8', '#E5E7EB'],
      url: 'https://united-state-control-room.vercel.app/',
      tier: 'value',
      locked: false,
      iframeBlocked: true,
      tagline: 'A distinctive control-room inspired towing website concept.',
      highlights: ['Value package sample', 'Towing business focus', 'Open live website'],
    },
    {
      id: 'starter-247-towing',
      rank: 3,
      name: 'Business Name 24/7 Towing',
      colors: ['#F5F3EE', '#B6822A', '#161719'],
      url: 'https://business-name-247-towing-roadside-a.vercel.app/',
      tier: 'value',
      locked: false,
      tagline: 'A 24/7 towing and roadside website concept.',
      highlights: ['Value package sample', '24/7 roadside focus', 'Open live website'],
    },
    {
      id: 'northline-towing',
      rank: 4,
      name: 'Northline Towing',
      colors: ['#14213D', '#FCA311', '#E5E5E5'],
      url: 'https://northline-towing-demo1.vercel.app/',
      tier: 'value',
      locked: false,
      iframeBlocked: true,
      tagline: 'A clean towing website concept from the Northline sample.',
      highlights: ['Value package sample', 'Towing business focus', 'Open live website'],
    },
    {
      id: 'apex-towing',
      rank: 1,
      name: 'Apex Towing',
      colors: ['#F4F5FB', '#536BFA', '#D9F3FF'],
      url: 'https://apex-towing-site.vercel.app/',
      tier: 'budget',
      locked: false,
      tagline: 'A bright, straightforward towing website concept.',
      highlights: ['Budget package sample', 'Towing business focus', 'Open live website'],
    },
    {
      id: 'beacon-roadside',
      rank: 2,
      name: 'Beacon Roadside',
      colors: ['#070B12', '#FF9500', '#F8FAFC'],
      url: 'https://beacon-roadside.vercel.app/',
      tier: 'budget',
      locked: false,
      tagline: 'A dark roadside assistance website concept.',
      highlights: ['Budget package sample', 'Roadside assistance focus', 'Open live website'],
    },
    {
      id: 'ironbridge-recovery',
      rank: 3,
      name: 'Ironbridge Recovery',
      colors: ['#0B0D10', '#F99C00', '#F4F5F7'],
      url: 'https://ironbridge-recovery.vercel.app/',
      tier: 'budget',
      locked: false,
      tagline: 'A bold vehicle recovery website concept.',
      highlights: ['Budget package sample', 'Vehicle recovery focus', 'Open live website'],
    },
    {
      id: 'ironclad-towing',
      rank: 4,
      name: 'Ironclad Towing',
      colors: ['#0C1B33', '#2563EB', '#F5F6F8'],
      url: 'https://ironclad-towing-professional-site.vercel.app/',
      tier: 'budget',
      locked: false,
      tagline: 'A classic towing website concept.',
      highlights: ['Budget package sample', 'Towing business focus', 'Open live website'],
    },
  ],
};
