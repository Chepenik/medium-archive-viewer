export const SITE_URL = 'https://chepsblog.com';
export const SITE_NAME = "Chep's Blog";
export const SITE_DESCRIPTION =
  "A personal writing archive by Conor Chepenik. I've decided to write everyday for the rest of my life or until Medium goes out of business.";
export const DEFAULT_IMAGE = 'https://i.nostr.build/WRENNwgKeliYZ52G.jpg';
export const RSS_ALTERNATE = { 'application/rss+xml': `${SITE_URL}/rss.xml` };

/** The only address the site shows. */
export const CONTACT_EMAIL = 'binmucker@proton.me';

export const AUTHOR = {
  '@type': 'Person',
  name: 'Conor Chepenik',
  url: 'https://www.binmucker.com',
  email: CONTACT_EMAIL,
  sameAs: [
    'https://www.binmucker.com',
    'https://medium.com/@chepenikconor',
    'https://x.com/ConorChepenik',
    'https://www.linkedin.com/in/conorchepenik/',
  ],
};

export const PODCAST = {
  name: 'The Conor Chepenik Podcast',
  url: 'https://podcasts.apple.com/us/podcast/the-conor-chepenik-podcast/id1510666318',
};

/** Conor's other sites, linked from the footer and llms.txt. */
export const PROJECTS = [
  { name: 'binmucker.com', url: 'https://www.binmucker.com' },
  { name: 'Blog', url: 'https://www.binmucker.com/blog' },
  { name: 'Ryracer', url: 'https://ryracer.com' },
  { name: 'Bitcoin Coloring', url: 'https://bitcoincoloring.com' },
  { name: 'Fortune Sats', url: 'https://fortunesats.com' },
  { name: 'Guitar GUI', url: 'https://guitargui.com' },
];

export const articleUrl = (id: string) => `${SITE_URL}/article/${id}`;

/** Serialise JSON-LD so article text can never close the script tag. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

/** Format a YYYY-MM-DD day without any timezone shifting. Safe on client and server. */
export function formatDay(day: string, month: 'short' | 'long' = 'short'): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month,
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** Schema.org breadcrumb trail, home first. */
export const breadcrumbs = (trail: [name: string, url: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [[SITE_NAME, SITE_URL] as const, ...trail].map(([name, item], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item,
  })),
});
