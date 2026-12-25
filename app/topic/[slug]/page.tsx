import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { NextSteps } from '../../components/NextSteps';
import { PostGroups, groupPosts } from '../../components/PostGroups';
import { SiteFooter } from '../../components/SiteFooter';
import { SiteNav } from '../../components/SiteNav';
import { fullTitle } from '../../../lib/archive';
import { TOPICS, getInDepth, getTopic, getTopicPosts } from '../../../lib/hubs';
import { AUTHOR, RSS_ALTERNATE, SITE_URL, articleUrl, breadcrumbs, formatDay, jsonLd } from '../../../lib/site';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return TOPICS.map(({ slug }) => ({ slug }));
}

function describe(slug: string, name: string) {
  const posts = getTopicPosts(slug);
  const since = formatDay(posts[posts.length - 1].day, 'long');
  return `${posts.length.toLocaleString('en-US')} posts on ${name === 'AI' || name === 'Bitcoin' || name === 'Nostr' ? name : name.toLowerCase()} by Conor Chepenik, who has written every day for years. From ${since} to ${formatDay(posts[0].day, 'long')}, newest first.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = getTopic((await params).slug);
  if (!topic) return {};
  const title = `${topic.name}: ${getTopicPosts(topic.slug).length} posts by Conor Chepenik`;
  const description = describe(topic.slug, topic.name);
  const url = `${SITE_URL}/topic/${topic.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url, types: RSS_ALTERNATE },
    openGraph: { type: 'website', url, title, description },
  };
}

export default async function TopicPage({ params }: Props) {
  const topic = getTopic((await params).slug);
  if (!topic) notFound();
  const posts = getTopicPosts(topic.slug);
  const inDepth = getInDepth(topic.slug);
  const url = `${SITE_URL}/topic/${topic.slug}`;
  const page = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: topic.name,
    description: describe(topic.slug, topic.name),
    url,
    inLanguage: 'en',
    author: AUTHOR,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: posts.length,
      itemListElement: posts.slice(0, 20).map((post, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: fullTitle(post),
        url: articleUrl(post.id),
      })),
    },
  };

  return (
    <div className="min-h-screen bg-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(page) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([['Topics', `${SITE_URL}/topics`], [topic.name, url]])) }}
      />
      <SiteNav />
      <main className="max-w-3xl mx-auto px-6 pt-12">
        <h1 className="font-heading text-4xl sm:text-5xl">{topic.name}</h1>
        <p className="mt-4 text-lg text-text-secondary">{describe(topic.slug, topic.name)}</p>

        {inDepth.length > 1 && (
          <section className="mt-10">
            <h2 className="font-heading text-2xl mb-4">In depth</h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {inDepth.map((post) => (
                <li key={post.id}>
                  <Link
                    href={`/article/${post.id}`}
                    prefetch={false}
                    className="group block h-full p-5 rounded-lg bg-bg-secondary hover:bg-border/60 transition-colors"
                  >
                    <h3 className="font-heading text-lg group-hover:text-accent transition-colors">{post.headline}</h3>
                    <p className="mt-2 text-base text-text-secondary line-clamp-3">{post.excerpt}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-12">
          <PostGroups groups={groupPosts(posts, ({ day }) => day.slice(0, 4), (year) => year)} />
        </div>
        <NextSteps />
      </main>
      <SiteFooter />
    </div>
  );
}
