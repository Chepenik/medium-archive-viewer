import type { Metadata } from 'next';
import { ArchiveList } from './components/ArchiveList';
import { getAllMeta } from '../lib/archive';
import { AUTHOR, RSS_ALTERNATE, SITE_DESCRIPTION, SITE_NAME, SITE_URL, jsonLd } from '../lib/site';

const title = "Chep's Blog: Conor Chepenik's daily writing on Bitcoin, family, faith and AI";

export const metadata: Metadata = {
  title: { absolute: title },
  description: `${getAllMeta().length.toLocaleString('en-US')} posts and counting. Conor Chepenik writes every day about Bitcoin, money, family, faith, AI and golf. Search them all or browse by topic.`,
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
