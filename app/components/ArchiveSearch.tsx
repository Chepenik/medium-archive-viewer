'use client';

import { ReactNode, useMemo, useRef, useState } from 'react';
import { ArticleRow, RowArticle } from './ArticleRow';

interface IndexEntry extends RowArticle {
  excerpt: string;
}

const RESULTS_STEP = 50;

/**
 * Search box, tag filters and result list. The server-rendered list comes in as
 * children and stays on screen until the visitor searches; only then is the
 * metadata for the whole archive downloaded.
 */
export function ArchiveSearch({
  intro,
  tags,
  children,
}: {
  intro: ReactNode;
  tags: [string, number][];
  children: ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [index, setIndex] = useState<IndexEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(RESULTS_STEP);
  const requested = useRef(false);

  const loadIndex = async () => {
    if (requested.current) return;
    requested.current = true;
    setFailed(false);
    try {
      const response = await fetch('/archive-index.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setIndex(await response.json());
    } catch {
      requested.current = false;
      setFailed(true);
    }
  };

  const selectTag = (tag: string | null) => {
    setSelectedTag(tag);
    setLimit(RESULTS_STEP);
    if (tag) loadIndex();
  };

  const search = query.trim().toLowerCase();
  const filtering = search !== '' || selectedTag !== null;

  const results = useMemo(() => {
    if (!index || !filtering) return [];
    const terms = search.split(/\s+/);
    const matches = index.filter((article) => {
      if (selectedTag && !article.tags.includes(selectedTag)) return false;
      const text = `${article.title} ${article.tags.join(' ')} ${article.excerpt}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    });
    // Exact title first ("Day 100" before "Day 1000"), then titles, then the rest.
    const rank = ({ title }: IndexEntry) => {
      const lower = title.toLowerCase();
      return lower === search ? 0 : lower.includes(search) ? 1 : 2;
    };
    return search ? matches.sort((a, b) => rank(a) - rank(b)) : matches;
  }, [index, filtering, search, selectedTag]);

  const tagClass = (active: boolean) =>
    `px-3 py-1.5 text-sm rounded-full transition-colors duration-200 ${
      active ? 'bg-accent text-white' : 'bg-bg-secondary text-text-secondary hover:text-text hover:bg-border'
    }`;

  return (
    <>
      <header className="border-b border-border">
        <div className="max-w-4xl mx-auto px-6 py-8">
          {intro}

          {/* Search */}
          <div className="mt-8">
            <div className="relative">
              <input
                type="text"
                placeholder="Search all articles..."
                aria-label="Search all articles"
                value={query}
                onFocus={loadIndex}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(RESULTS_STEP);
                  loadIndex();
                }}
                className="w-full px-4 py-3 pl-12 bg-bg-secondary border border-border rounded-lg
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

            {/* Tags */}
            {tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => selectTag(null)} className={tagClass(!selectedTag)}>
                  All
                </button>
                {tags.map(([tag, count]) => (
                  <button
                    key={tag}
                    onClick={() => selectTag(selectedTag === tag ? null : tag)}
                    className={tagClass(selectedTag === tag)}
                  >
                    {tag}
                    <span className="ml-1.5 opacity-60">{count}</span>
                  </button>
                ))}
              </div>
            )}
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
            <p className="text-text-secondary">No articles found matching your search.</p>
          </div>
        ) : (
          <>
            <div className="text-text-secondary text-sm mb-6" role="status">
              {results.length.toLocaleString()} of {index.length.toLocaleString()} articles match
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
                  className="px-6 py-3 bg-accent text-white rounded-lg font-medium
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
