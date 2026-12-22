import type { Metadata } from 'next';
import { ArchiveList } from './components/ArchiveList';
import { AUTHOR, RSS_ALTERNATE, SITE_DESCRIPTION, SITE_NAME, SITE_URL, jsonLd } from '../lib/site';

export const metadata: Metadata = {
  alternates: { canonical: SITE_URL, types: RSS_ALTERNATE },
};

export default function Home() {
  const blog = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: 'en',
    author: AUTHOR,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(blog) }} />
      <ArchiveList page={1} />
    </>
  );
}
