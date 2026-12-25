import Link from 'next/link';
import { PAGE_SIZE, getAllMeta, getPage, getPageCount } from '../../lib/archive';
import { ArchiveSearch } from './ArchiveSearch';
import { ArticleRow } from './ArticleRow';
import { BrowseLinks } from './BrowseLinks';
import { NextSteps } from './NextSteps';
import { SiteFooter } from './SiteFooter';
import { ThemeToggle } from './ThemeToggle';

const pageHref = (page: number) => (page === 1 ? '/' : `/page/${page}`);

/** First, last, and neighbouring pages, plus every tenth so crawl depth stays low. */
function pageNumbers(current: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === count || Math.abs(n - current) <= 2 || n % 10 === 0,
  );
}

function Pagination({ page, count }: { page: number; count: number }) {
  const buttonClass =
    'px-6 py-3 bg-accent text-bg rounded-lg font-medium hover:bg-accent-hover transition-colors duration-200';
  return (
    <nav aria-label="Archive pages" className="mt-8 text-center">
      <div className="flex justify-center gap-4">
        {page > 1 && (
          <Link href={pageHref(page - 1)} prefetch={false} rel="prev" className={buttonClass}>
            Newer Articles
          </Link>
        )}
        {page < count && (
          <Link href={pageHref(page + 1)} prefetch={false} rel="next" className={buttonClass}>
            Older Articles
          </Link>
        )}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-x-1 gap-y-2 text-sm">
        {pageNumbers(page, count).map((n) =>
          n === page ? (
            <span key={n} aria-current="page" className="px-3 py-2 text-accent font-medium">
              {n}
            </span>
          ) : (
            <Link
              key={n}
              href={pageHref(n)}
              prefetch={false}
              aria-label={`Page ${n}`}
              className="px-3 py-2 text-text-secondary hover:text-text transition-colors"
            >
              {n}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}

export function ArchiveList({ page }: { page: number }) {
  const total = getAllMeta().length;
  const articles = getPage(page);
  const first = (page - 1) * PAGE_SIZE + 1;

  const intro = (
    <>
          <div className="flex justify-between items-start gap-6">
            <div className="min-w-0 flex-1 pr-4">
              <h1 className="font-heading text-4xl sm:text-5xl tracking-tight leading-tight pb-1 mb-2 bg-gradient-to-r from-orange-500 to-amber-500 dark:from-orange-400 dark:to-amber-400 bg-clip-text text-transparent inline-block">
                Chep&apos;s Blog
              </h1>
              <p className="text-text-secondary text-lg italic">
                &quot;It is the mark of an educated mind to be able to entertain a thought without accepting it.&quot; — Aristotle
              </p>
            </div>
            <div className="shrink-0 pt-1">
              <ThemeToggle />
            </div>
          </div>

          {/* Mission Statement */}
          <div className="mt-8 p-6 bg-bg-secondary rounded-lg border-l-4 border-accent">
            <p className="text-text leading-relaxed">
              I made a commitment to write every day for the rest of my life, or until Medium goes out of business. After years of keeping that promise, I built this archive as a backup and a <span className="text-accent font-medium">digital legacy</span>. As AI continues to evolve, I hope my children and their children will be able to have conversations with their ancestors through these words.
            </p>
            <div className="mt-4 pt-4 border-t border-border">
              <span className="font-heading text-2xl text-accent">{total.toLocaleString('en-US')}</span>
              <span className="text-text-secondary ml-2">articles archived and counting</span>
            </div>
          </div>
    </>
  );

  return (
    <div className="min-h-screen bg-bg">
      {/* Keyed so an active search is cleared when moving between pages */}
      <ArchiveSearch key={page} intro={intro} browse={<BrowseLinks />}>
        <div className="text-text-secondary text-sm mb-6">
          Showing {first.toLocaleString('en-US')}–{(first + articles.length - 1).toLocaleString('en-US')} of{' '}
          {total.toLocaleString('en-US')} articles
        </div>
        <div className="space-y-1">
          {articles.map(({ id, title, headline, day, tags, minutes }) => (
            <ArticleRow key={id} article={{ id, title, headline, date: day, tags, minutes }} />
          ))}
        </div>
        <Pagination page={page} count={getPageCount()} />
        <div className="mt-16">
          <NextSteps />
        </div>
      </ArchiveSearch>
      <SiteFooter />
    </div>
  );
}
