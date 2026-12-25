import Link from 'next/link';
import { getYears } from '../../lib/archive';
import { TOPICS, getTopicPosts } from '../../lib/hubs';

const chip =
  'inline-block px-3 py-1.5 text-sm rounded-full bg-bg-secondary text-text-secondary hover:text-text hover:bg-border transition-colors duration-200';

const SHOWN = 8;

/** Main topics and every year, so any post is two clicks away. */
export function BrowseLinks() {
  return (
    <div className="space-y-4">
      <nav aria-label="Topics">
        <h2 className="text-sm font-body font-normal tracking-normal text-text-secondary mb-2">Browse by topic</h2>
        <ul className="flex flex-wrap gap-2">
          {TOPICS.slice(0, SHOWN).map(({ slug, name }) => (
            <li key={slug}>
              <Link href={`/topic/${slug}`} prefetch={false} className={chip}>
                {name} <span>{getTopicPosts(slug).length}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href="/topics" prefetch={false} className={`${chip} text-accent`}>
              All topics
            </Link>
          </li>
        </ul>
      </nav>
      <nav aria-label="Years">
        <h2 className="text-sm font-body font-normal tracking-normal text-text-secondary mb-2">Browse by year</h2>
        <ul className="flex flex-wrap gap-2">
          {getYears().map((year) => (
            <li key={year}>
              <Link href={`/year/${year}`} prefetch={false} className={chip}>
                {year}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
