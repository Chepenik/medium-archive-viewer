import type { Metadata } from 'next';
import Link from 'next/link';
import { NextSteps } from '../components/NextSteps';
import { SiteFooter } from '../components/SiteFooter';
import { SiteNav } from '../components/SiteNav';
import { getAllMeta, getYears } from '../../lib/archive';
import { TOPICS, getTopicPosts } from '../../lib/hubs';
import { RSS_ALTERNATE, SITE_URL } from '../../lib/site';

const title = 'Browse by topic and year';
const description = `Conor Chepenik's daily writing sorted by topic (${TOPICS.slice(0, 6)
  .map(({ name }) => name)
  .join(', ')} and more) and by year.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/topics`, types: RSS_ALTERNATE },
  openGraph: { type: 'website', url: `${SITE_URL}/topics`, title, description },
};

export default function TopicsPage() {
  const all = getAllMeta();
  return (
    <div className="min-h-screen bg-bg">
      <SiteNav />
      <main className="max-w-3xl mx-auto px-6 pt-12">
        <h1 className="font-heading text-4xl sm:text-5xl">Topics</h1>
        <p className="mt-4 text-lg text-text-secondary">
          A post can be under more than one topic, and plenty of days are under none. The years below hold all{' '}
          {all.length.toLocaleString('en-US')}.
        </p>
        <ul className="mt-8">
          {TOPICS.map(({ slug, name }) => {
            const posts = getTopicPosts(slug);
            return (
              <li key={slug} className="border-b border-border/60">
                <Link href={`/topic/${slug}`} prefetch={false} className="group block py-4">
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="font-heading text-xl group-hover:text-accent transition-colors">{name}</span>
                    <span className="shrink-0 text-sm text-text-secondary">{posts.length} posts</span>
                  </span>
                  <span className="block mt-1 text-base text-text-secondary">Latest: {posts[0].headline}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <h2 className="font-heading text-3xl mt-14">Years</h2>
        <ul className="mt-4 grid gap-3 grid-cols-2 sm:grid-cols-4">
          {getYears().map((year) => (
            <li key={year}>
              <Link
                href={`/year/${year}`}
                prefetch={false}
                className="group block p-4 rounded-lg bg-bg-secondary hover:bg-border/60 transition-colors"
              >
                <span className="block font-heading text-xl group-hover:text-accent transition-colors">{year}</span>
                <span className="text-sm text-text-secondary">{all.filter(({ day }) => day.startsWith(year)).length} posts</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-14">
          <NextSteps />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
