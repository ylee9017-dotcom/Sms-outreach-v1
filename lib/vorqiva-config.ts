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
  thumbnailUrl?: string;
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
    // TOP TIER — premium showcase options
    {
      id: 'brooklyn-roadside',
      rank: 1,
      name: 'Brooklyn Roadside',
      colors: ['#101D27', '#D9FF75', '#F3F1E9'],
      url: 'https://brooklyn-roadside-site.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/brooklyn-roadside.jpg',
      tier: 'top',
      locked: false,
      tagline: 'Premium towing and roadside website concept.',
      highlights: ['Live website preview', 'Towing industry design', 'Open full website'],
    },
    {
      id: 'united-state-towing',
      rank: 2,
      name: 'United State Towing Pro',
      colors: ['#0D1117', '#FFD60A', '#FF5B14'],
      url: 'https://united-state-towing-pro1.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/united-state-towing.jpg',
      tier: 'top',
      locked: false,
      tagline: 'Bold, high-impact towing website concept.',
      highlights: ['Live website preview', 'Towing industry design', 'Open full website'],
    },
    {
      id: 'pinnacle-towing',
      rank: 3,
      name: 'Pinnacle Towing Premium Portal',
      colors: ['#0B1D14', '#B68B3A', '#F7F4EC'],
      url: 'https://pinnacle-towing-premium-portal.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/pinnacle-towing.jpg',
      tier: 'top',
      locked: false,
      tagline: 'Premium towing and roadside website concept.',
      highlights: ['Live website preview', 'Premium visual direction', 'Open full website'],
    },

    {
      id: 'ironhook-towing',
      rank: 4,
      name: 'Ironhook Towing',
      colors: ['#111827', '#D4A24C', '#F8FAFC'],
      url: 'https://ironhooktowing.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/ironhook-towing.jpg',
      tier: 'top',
      locked: false,
      tagline: 'Premium towing and roadside website concept.',
      highlights: ['Live website preview', 'Premium towing design', 'Open full website'],
    },

    {
      id: 'steadfast-towing-recovery',
      rank: 5,
      name: 'Steadfast Towing & Recovery',
      colors: ['#14202B', '#D9A441', '#F5F7FA'],
      url: 'https://steadfast-towing-recovery.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/steadfast-towing-recovery.jpg',
      tier: 'top',
      locked: false,
      tagline: 'Premium towing and vehicle recovery website concept.',
      highlights: ['Live website preview', 'Towing and recovery design', 'Open full website'],
    },

    // VALUE FOR MONEY — balanced showcase options
    {
      id: 'roadside-assistance-agency',
      rank: 4,
      name: 'Roadside Assistance Agency',
      colors: ['#0D0F12', '#F5A623', '#E53935'],
      url: 'https://roadside-assistance-agency-site-wg3yjg5ib-ylee9017-9791.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/roadside-assistance-agency.jpg',
      tier: 'value',
      locked: false,
      tagline: 'Roadside assistance website concept.',
      highlights: ['Live website preview', 'Roadside service layout', 'Open full website'],
    },
    {
      id: 'united-state-control-room',
      rank: 5,
      name: 'United State Control Room',
      colors: ['#111827', '#38BDF8', '#F8FAFC'],
      url: 'https://united-state-control-room.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/united-state-control-room.jpg',
      tier: 'value',
      locked: false,
      tagline: 'Towing and roadside website concept.',
      highlights: ['Live website preview', 'Distinct visual direction', 'Open full website'],
    },
    {
      id: '247-towing-roadside',
      rank: 6,
      name: '24/7 Towing & Roadside',
      colors: ['#F5F3EE', '#B6822A', '#161719'],
      url: 'https://business-name-247-towing-roadside-a.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/247-towing-roadside.jpg',
      tier: 'value',
      locked: false,
      tagline: 'Towing and roadside website concept.',
      highlights: ['Live website preview', 'Towing service layout', 'Open full website'],
    },
    {
      id: 'northline-towing',
      rank: 7,
      name: 'Northline Towing',
      colors: ['#14263D', '#4D91C6', '#F4F6F8'],
      url: 'https://northline-towing-demo1.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/northline-towing.jpg',
      tier: 'value',
      locked: false,
      tagline: 'Towing website concept.',
      highlights: ['Live website preview', 'Towing industry design', 'Open full website'],
    },

    // BUDGET FRIENDLY — straightforward showcase options
    {
      id: 'apex-towing',
      rank: 8,
      name: 'Apex Towing',
      colors: ['#F4F5FB', '#536BFA', '#D9F3FF'],
      url: 'https://apex-towing-site.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/apex-towing.jpg',
      tier: 'budget',
      locked: false,
      tagline: 'Clean, modern towing website concept.',
      highlights: ['Live website preview', 'Straightforward service layout', 'Open full website'],
    },
    {
      id: 'beacon-roadside',
      rank: 9,
      name: 'Beacon Roadside',
      colors: ['#070B12', '#FF9500', '#F8FAFC'],
      url: 'https://beacon-roadside.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/beacon-roadside.jpg',
      tier: 'budget',
      locked: false,
      tagline: 'Roadside assistance website concept.',
      highlights: ['Live website preview', 'Roadside service layout', 'Open full website'],
    },
    {
      id: 'miller-towing-roadside',
      rank: 11,
      name: 'Miller Towing & Roadside',
      colors: ['#111827', '#E5A12A', '#F8FAFC'],
      url: 'https://miller-towing-roadside.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/miller-towing-roadside.jpg',
      tier: 'budget',
      locked: false,
      tagline: 'Clean, modern towing and roadside website concept.',
      highlights: ['Live website preview', 'Towing and roadside layout', 'Open full website'],
    },
    {
      id: 'apex-recovery-alpha',
      rank: 12,
      name: 'Apex Recovery',
      colors: ['#111827', '#F97316', '#F8FAFC'],
      url: 'https://apex-recovery-alpha.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/apex-recovery-alpha.jpg',
      tier: 'budget',
      locked: false,
      tagline: 'Modern towing and vehicle recovery website concept.',
      highlights: ['Live website preview', 'Recovery service layout', 'Open full website'],
    },
    {
      id: 'ironbridge-recovery',
      rank: 10,
      name: 'Ironbridge Recovery',
      colors: ['#0B0D10', '#F99C00', '#F4F5F7'],
      url: 'https://ironbridge-recovery.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/ironbridge-recovery.jpg',
      tier: 'budget',
      locked: false,
      tagline: 'Recovery and towing website concept.',
      highlights: ['Live website preview', 'Recovery service layout', 'Open full website'],
    },
    {
      id: 'ironclad-towing',
      rank: 8,
      name: 'Ironclad Towing',
      colors: ['#0C1B33', '#2563EB', '#F5F6F8'],
      url: 'https://ironclad-towing-professional-site.vercel.app/',
      thumbnailUrl: '/sample-thumbnails/ironclad-towing.jpg',
      tier: 'value',
      locked: false,
      tagline: 'Professional towing website concept.',
      highlights: ['Live website preview', 'Towing industry design', 'Open full website'],
    },
  ],
};
