import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown, { type Components } from 'react-markdown';
import { CopyLinkButton } from '../../components/CopyLinkButton';
import { ProjectLinks } from '../../components/ProjectLinks';
import { ThemeToggle } from '../../components/ThemeToggle';
import { type ArticleMeta, getAllMeta, getArticle, getNeighbours } from '../../../lib/archive';
import { AUTHOR, DEFAULT_IMAGE, RSS_ALTERNATE, SITE_NAME, articleUrl, formatDay, jsonLd } from '../../../lib/site';
import { truncate } from '../../../lib/text';

type Props = { params: Promise<{ id: string }> };

// Every article is built ahead of time; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllMeta().map(({ id }) => ({ id }));
}

const firstImage = (content: string) =>
  content.match(/\]\((https:\/\/miro\.medium\.com\/[^\s)]+)\)/)?.[1] ?? DEFAULT_IMAGE;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getArticle((await params).id);
  if (!article) return {};
  const { title, publishedAt, tags } = article;
  const description = truncate(article.excerpt, 160);
  const url = articleUrl(article.id);
  const images = [firstImage(article.content)];
  return {
    title,
    description,
    keywords: tags,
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

const markdownComponents: Components = {
  // eslint-disable-next-line @next/next/no-img-element
  img: ({ node: _node, alt, ...props }) => <img {...props} alt={alt ?? ''} loading="lazy" decoding="async" />,
};

/** Embeds were archived as raw iframe tags, which Markdown prints as text. Link to the source instead. */
function linkEmbeds(content: string): string {
  return content.replace(/^<iframe\b[^>]*?\bsrc="([^"]+)"[^>]*>(?:\s*<\/iframe>)?[ \t]*$/gm, (tag, src: string) => {
    try {
      const embed = new URL(src.replace(/&amp;/g, '&'));
      const target = new URL(embed.searchParams.get('url') ?? embed.href);
      if (!/^https?:$/.test(target.protocol)) return tag;
      return `[View embedded content on ${target.hostname.replace(/^www\./, '')}](<${target.href}>)`;
    } catch {
      return tag;
    }
  });
}

function NeighbourLink({ article, label, rel }: { article: ArticleMeta; label: string; rel: string }) {
  return (
    <Link href={`/article/${article.id}`} prefetch={false} rel={rel} className="group">
      <span className="block text-text-muted">{label}</span>
      <span className="font-heading text-text-secondary group-hover:text-accent transition-colors">
        {article.title}
      </span>
    </Link>
  );
}

export default async function ArticlePage({ params }: Props) {
  const article = getArticle((await params).id);
  if (!article) notFound();

  const { prev, next } = getNeighbours(article.id);
  const url = articleUrl(article.id);
  const posting = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    url,
    mainEntityOfPage: url,
    image: firstImage(article.content),
    keywords: article.tags,
    wordCount: article.words,
    inLanguage: 'en',
    author: AUTHOR,
    isBasedOn: article.url,
  };

  return (
    <div className="min-h-screen bg-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(posting) }} />

      {/* Navigation */}
      <nav className="border-b border-border sticky top-0 bg-bg/95 backdrop-blur-sm z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex justify-between items-center">
          <Link
            href="/"
            className="group flex items-center gap-2 text-text-secondary hover:text-text transition-colors"
          >
            <svg
              className="w-5 h-5 transform group-hover:-translate-x-1 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
            </svg>
            <span>Back to archive</span>
          </Link>
          <ThemeToggle />
        </div>
      </nav>

      {/* Article Header */}
      <header className="max-w-3xl mx-auto px-6 pt-12 pb-8">
        <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-tight mb-6">
          {article.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-text-secondary">
          <time dateTime={article.publishedAt} className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {formatDay(article.day, 'long')}
          </time>

          <span className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {article.minutes} min read
          </span>

          <span className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            {article.words.toLocaleString('en-US')} words
          </span>
        </div>

        {article.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {article.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 text-sm bg-bg-secondary text-text-secondary rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Article Content */}
      <main className="max-w-3xl mx-auto px-6 pb-16">
        <article className="prose prose-lg prose-stone dark:prose-invert prose-archive max-w-none
                          prose-headings:font-heading prose-headings:tracking-tight
                          prose-p:leading-relaxed prose-p:text-text
                          prose-a:text-accent prose-a:no-underline hover:prose-a:underline
                          prose-blockquote:border-accent prose-blockquote:text-text-secondary
                          prose-strong:text-text prose-strong:font-semibold
                          prose-code:text-text prose-code:bg-bg-secondary prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded
                          prose-pre:bg-bg-secondary prose-pre:text-text
                          prose-img:rounded-lg prose-img:shadow-md">
          <ReactMarkdown components={markdownComponents}>{linkEmbeds(article.content)}</ReactMarkdown>
        </article>
      </main>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-3xl mx-auto px-6 py-8">
          <nav aria-label="Adjacent articles" className="flex justify-between gap-6 mb-8 text-sm">
            <div>{prev && <NeighbourLink article={prev} label="Previous" rel="prev" />}</div>
            <div className="text-right">{next && <NeighbourLink article={next} label="Next" rel="next" />}</div>
          </nav>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <Link
              href="/"
              className="group flex items-center gap-2 text-text-secondary hover:text-text transition-colors"
            >
              <svg
                className="w-5 h-5 transform group-hover:-translate-x-1 transition-transform"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back to archive</span>
            </Link>

            <div className="flex items-center gap-4">
              <CopyLinkButton url={url} />

              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 text-sm text-text-secondary hover:text-text
                         bg-bg-secondary hover:bg-border rounded-lg transition-colors"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                Share
              </a>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-border">
            <ProjectLinks />
          </div>
        </div>
      </footer>
    </div>
  );
}
