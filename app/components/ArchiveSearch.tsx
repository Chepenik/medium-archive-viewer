'use client';

import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { fold } from '../../lib/text';
import { ArticleRow, RowArticle } from './ArticleRow';

interface IndexEntry extends RowArticle {
  excerpt: string;
}

const RESULTS_STEP = 50;

/**
 * Search box and result list. The server-rendered list comes in as children and
 * stays on screen until the visitor searches; only then is the index of the whole
 * archive downloaded. Matches in titles, tags and openings show at once, then the
 * server adds posts that only mention the words further down. The search is kept in the address (?q=), so it can be shared
 * and is still there after opening a result and going back.
 */
export function ArchiveSearch({
  intro,
  browse,
  children,
}: {
  intro: ReactNode;
  browse: ReactNode;
  children: ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<(IndexEntry & { named: string; text: string })[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(RESULTS_STEP);
  const [deep, setDeep] = useState<{ search: string; ids: Set<string> } | null>(null);
  const requested = useRef(false);

  const loadIndex = async () => {
    if (requested.current) return;
    requested.current = true;
    setFailed(false);
    try {
      const response = await fetch('/archive-index.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const entries: IndexEntry[] = await response.json();
      setIndex(
        entries.map((entry) => ({
          ...entry,
          named: ` ${fold(`${entry.title} ${entry.headline}`)}`,
          text: ` ${fold(`${entry.title} ${entry.headline} ${entry.tags.join(' ')} ${entry.excerpt}`)}`,
        })),
      );
    } catch {
      requested.current = false;
      setFailed(true);
    }
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    setLimit(RESULTS_STEP);
    if (value.trim()) loadIndex();
    const url = new URL(window.location.href);
    if (value.trim()) url.searchParams.set('q', value.trim());
    else url.searchParams.delete('q');
    window.history.replaceState(window.history.state, '', url);
  };

  useEffect(() => {
    const shared = new URLSearchParams(window.location.search).get('q');
    // The page is static, so a shared search can only be read once it is in the browser.
    if (shared) changeQuery(shared);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const search = fold(query).trim();
  const filtering = search !== '';

  useEffect(() => {
    if (search.length < 2) return;
    const stop = new AbortController();
    const wait = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(search)}`, { signal: stop.signal });
        if (response.ok) setDeep({ search, ids: new Set((await response.json()).ids) });
      } catch {
        // The instant results are still on screen.
      }
    }, 300);
    return () => {
      clearTimeout(wait);
      stop.abort();
    };
  }, [search]);

  const results = useMemo(() => {
    if (!index || !filtering) return [];
    const terms = search.split(/\s+/);
    // Exact title first ("Day 100" before "Day 1000"), then words in the title, then the
    // rest. A term counts from the start of a word, so "ai" does not find "said".
    const rank = ({ title, headline, named }: (typeof index)[number]) =>
      fold(title) === search || fold(headline) === search ? 0 : terms.every((term) => named.includes(` ${term}`)) ? 1 : 2;
    const inText = deep?.search === search ? deep.ids : null;
    return index
      .flatMap((article): [typeof article, number][] => {
        if (terms.every((term) => article.text.includes(` ${term}`))) return [[article, rank(article)]];
        return inText?.has(article.id) ? [[article, 3]] : [];
      })
      .sort((a, b) => a[1] - b[1])
      .map(([article]) => article);
  }, [index, filtering, search, deep]);

  return (
    <>
      <header className="border-b border-border">
        <div className="max-w-4xl mx-auto px-6 py-8">
          {intro}

          {/* Search */}
          <div className="mt-8">
            <div className="relative">
              <input
                id="search"
                type="search"
                placeholder="Search every post"
                aria-label="Search every post"
                value={query}
                onFocus={loadIndex}
                onChange={(e) => changeQuery(e.target.value)}
                className="w-full scroll-mt-24 px-4 py-3 pl-12 bg-bg-secondary border border-border rounded-lg
                         text-text placeholder:text-text-muted
                         focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent
                         transition-colors duration-200"
              />
              <svg
                className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <div className="mt-6">{browse}</div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {!filtering ? (
          children
        ) : failed ? (
          <div className="text-center py-16">
            <p className="text-text-secondary mb-4">The archive index could not be loaded.</p>
            <button onClick={loadIndex} className="text-accent hover:text-accent-hover transition-colors">
              Try again
            </button>
          </div>
        ) : !index ? (
          <p className="text-center py-16 text-text-secondary">Searching the archive...</p>
        ) : results.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-text-secondary">Nothing found for &ldquo;{query.trim()}&rdquo;. Try fewer words, or pick a topic above.</p>
          </div>
        ) : (
          <>
            <div className="text-text-secondary text-sm mb-6" role="status">
              {results.length.toLocaleString('en-US')} of {index.length.toLocaleString('en-US')} posts match
            </div>
            <div className="space-y-1">
              {results.slice(0, limit).map((article) => (
                <ArticleRow key={article.id} article={article} />
              ))}
            </div>
            {results.length > limit && (
              <div className="mt-8 text-center">
                <button
                  onClick={() => setLimit(limit + RESULTS_STEP)}
                  className="px-6 py-3 bg-accent text-bg rounded-lg font-medium
                           hover:bg-accent-hover transition-colors duration-200"
                >
                  Show More Results
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
