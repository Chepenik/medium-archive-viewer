import Link from 'next/link';
import { getYears } from '../../lib/archive';
import { TOPICS, getTopicPosts } from '../../lib/hubs';

const chip =
  'inline-block px-3 py-1.5 text-sm rounded-full bg-bg-secondary text-text-secondary hover:text-text hover:bg-border transition-colors duration-200';

/** Topics and years, so every post is two clicks from any page that shows this. */
export function BrowseLinks() {
  return (
    <div className="space-y-4">
      <nav aria-label="Topics">
        <h2 className="text-sm font-body font-normal tracking-normal text-text-secondary mb-2">Browse by topic</h2>
        <ul className="flex flex-wrap gap-2">
          {TOPICS.map(({ slug, name }) => (
            <li key={slug}>
              <Link href={`/topic/${slug}`} prefetch={false} className={chip}>
                {name} <span className="opacity-70">{getTopicPosts(slug).length}</span>
              </Link>
            </li>
          ))}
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
