import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import { CopyLinkButton } from '../../components/CopyLinkButton';
import { NextSteps } from '../../components/NextSteps';
import { SiteFooter } from '../../components/SiteFooter';
import { SiteNav } from '../../components/SiteNav';
import { type ArticleMeta, fullTitle, getAllMeta, getArticle, getNeighbours } from '../../../lib/archive';
import { bodyOf, firstPhoto, isReferral, opensWithPhoto, photo, showsOwnTitle } from '../../../lib/body';
import { getTopicsOf } from '../../../lib/hubs';
import { getRelated } from '../../../lib/related';
import {
  AUTHOR,
  DEFAULT_IMAGE,
  RSS_ALTERNATE,
  SITE_NAME,
  SITE_URL,
  articleUrl,
  breadcrumbs,
  formatDay,
  jsonLd,
} from '../../../lib/site';
import { truncate } from '../../../lib/text';

type Props = { params: Promise<{ id: string }> };

// Every article is built ahead of time; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllMeta().map(({ id }) => ({ id }));
}

/** Link previews need a JPEG or PNG of a few hundred kilobytes, not the original. */
function socialImage(content: string): string {
  const first = firstPhoto(content);
  return first ? photo(first, 1200, '') : DEFAULT_IMAGE;
}

/** Excerpts that repeat across drafts are told apart in the archive index, by id. */
const metaOf = (id: string) => getAllMeta().find((article) => article.id === id)!;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getArticle((await params).id);
  if (!article) return {};
  const { publishedAt, tags } = article;
  const title = fullTitle(article);
  const description = truncate(metaOf(article.id).excerpt, 160);
  const url = articleUrl(article.id);
  const images = [socialImage(article.content)];
  return {
    title,
    description,
    alternates: { canonical: url, types: RSS_ALTERNATE },
    openGraph: {
      type: 'article',
      locale: 'en_US',
      siteName: SITE_NAME,
      url,
      title,
      description,
      publishedTime: publishedAt,
      authors: [AUTHOR.url],
      tags,
      images,
    },
    twitter: { card: 'summary_large_image', title, description, creator: '@conaboricua', images },
  };
}

function markdownComponents(photoFirst: boolean): Components {
  let photos = 0;
  return {
    a: ({ href, title, children }) => (
      <a href={href} title={title} rel={isReferral(href) ? 'sponsored' : undefined}>
        {children}
      </a>
    ),
    // The page has its own <h1>.
    h1: ({ children }) => <h2>{children}</h2>,
    img: ({ src, alt, title }) => {
      const leading = photos++ === 0 && photoFirst;
      const source = typeof src === 'string' ? src : '';
      const resized = photo(source, 1400);
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resized}
          srcSet={
            resized === source && !source.includes('/resize:fit:')
              ? undefined
              : [640, 828, 1400].map((width) => `${photo(source, width)} ${width}w`).join(', ')
          }
          sizes="(min-width: 768px) 720px, 100vw"
          alt={alt ?? ''}
          title={title}
          loading={leading ? 'eager' : 'lazy'}
          fetchPriority={leading ? 'high' : undefined}
          decoding="async"
          // Without these, Medium's image server sets a cookie and learns which post is being read.
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
        />
      );
    },
  };
}

function NeighbourLink({ article, label, rel }: { article: ArticleMeta; label: string; rel: string }) {
  return (
    <Link href={`/article/${article.id}`} prefetch={false} rel={rel} className="group block">
      <span className="block text-sm text-text-secondary">
        {label}
        {article.headline !== article.title && `: ${article.title}`}
      </span>
      <span className="font-heading group-hover:text-accent transition-colors">{article.headline}</span>
    </Link>
  );
}

export default async function ArticlePage({ params }: Props) {
  const article = getArticle((await params).id);
  if (!article) notFound();

  const { prev, next } = getNeighbours(article.id);
  const topics = getTopicsOf(article.id);
  const related = getRelated(article.id);
  const url = articleUrl(article.id);
  const body = bodyOf(article);
  const titled = showsOwnTitle(article);
  const posting = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.headline,
    alternativeHeadline: article.headline === article.title ? undefined : article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    url,
    mainEntityOfPage: url,
    image: socialImage(article.content),
    keywords: article.tags,
    about: topics.map(({ name }) => name),
    wordCount: article.words,
    inLanguage: 'en',
    author: AUTHOR,
    publisher: AUTHOR,
    isPartOf: { '@type': 'Blog', name: SITE_NAME, url: SITE_URL },
    sameAs: article.url,
  };
  const year = article.day.slice(0, 4);
  // Tags that are already shown as a topic link would only repeat it.
  const topicWords = new Set(topics.flatMap(({ name, tags }) => [name.toLowerCase(), ...tags]));
  const tags = article.tags.filter((tag) => !topicWords.has(tag.toLowerCase()));

  return (
    <div className="min-h-screen bg-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(posting) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(breadcrumbs([[year, `${SITE_URL}/year/${year}`], [fullTitle(article), url]])),
        }}
      />
      <SiteNav />

      <main className="max-w-3xl mx-auto px-6 pt-12">
        <article>
          <header className="pb-8">
            {titled ? (
              <h1 className="font-heading text-3xl sm:text-4xl leading-tight [overflow-wrap:anywhere]">
                <span className="block mb-2 font-body text-lg font-medium tracking-normal text-accent">{article.title}</span>{' '}
                {article.headline}
              </h1>
            ) : (
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl leading-tight [overflow-wrap:anywhere]">
                {article.title}
              </h1>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-base text-text-secondary">
              <time dateTime={article.publishedAt}>{formatDay(article.day, 'long')}</time>
              <span>{article.minutes} min read</span>
              <span>{article.words.toLocaleString('en-US')} words</span>
            </div>

            {(topics.length > 0 || tags.length > 0) && (
              <ul aria-label="Topics" className="flex flex-wrap items-center gap-2 mt-4 text-sm">
                {topics.map(({ slug, name }) => (
                  <li key={slug}>
                    <Link
                      href={`/topic/${slug}`}
                      prefetch={false}
                      className="inline-block px-3 py-1.5 bg-bg-secondary text-accent hover:bg-border rounded-full transition-colors"
                    >
                      {name}
                    </Link>
                  </li>
                ))}
                {tags.map((tag) => (
                  <li key={tag} className="px-1.5 text-text-secondary">
                    #{tag}
                  </li>
                ))}
              </ul>
            )}
          </header>

          <div className="prose prose-lg prose-archive max-w-none">
            <ReactMarkdown
              components={markdownComponents(opensWithPhoto(body))}
              remarkPlugins={[[remarkGfm, { singleTilde: false }], remarkBreaks]}
            >
              {body}
            </ReactMarkdown>
          </div>
        </article>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <CopyLinkButton url={url} />
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(fullTitle(article))}&url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 text-base text-text-secondary hover:text-text bg-bg-secondary hover:bg-border rounded-lg transition-colors"
          >
            Share on X
          </a>
        </div>

        <section id="related" aria-labelledby="related-title" className="mt-16">
          <h2 id="related-title" className="font-heading text-2xl">
            Related posts
          </h2>
          <ul className="mt-2">
            {related.map((post) => (
              <li key={post.id} className="border-b border-border/60">
                <Link href={`/article/${post.id}`} prefetch={false} className="group block py-4">
                  <span className="block text-sm text-text-secondary">
                    {post.headline !== post.title && `${post.title}, `}
                    <time dateTime={post.day}>{formatDay(post.day)}</time>
                  </span>
                  <span className="block font-heading text-lg group-hover:text-accent transition-colors [overflow-wrap:anywhere]">
                    {post.headline}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <nav aria-label="Previous and next day" className="mt-12 grid gap-6 sm:grid-cols-2">
          <div>{prev && <NeighbourLink article={prev} label="Previous" rel="prev" />}</div>
          <div className="sm:text-right">{next && <NeighbourLink article={next} label="Next" rel="next" />}</div>
        </nav>

        <div className="mt-14">
          <NextSteps />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
