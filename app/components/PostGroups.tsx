import Link from 'next/link';
import type { ArticleMeta } from '../../lib/archive';

export interface PostGroup {
  id: string;
  label: string;
  posts: ArticleMeta[];
}

const monthDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** Split posts into consecutive groups, keeping their order. */
export function groupPosts(posts: ArticleMeta[], idOf: (post: ArticleMeta) => string, labelOf: (id: string) => string) {
  const groups: PostGroup[] = [];
  for (const post of posts) {
    const id = idOf(post);
    if (groups.at(-1)?.id !== id) groups.push({ id, label: labelOf(id), posts: [] });
    groups.at(-1)!.posts.push(post);
  }
  return groups;
}

/** Every post on one line each, with links to jump between groups. */
export function PostGroups({ groups }: { groups: PostGroup[] }) {
  return (
    <section id="posts" aria-label="All posts">
      {groups.length > 1 && (
        <nav aria-label="Jump to" className="flex flex-wrap gap-2 mb-10">
          {groups.map(({ id, label, posts }) => (
            <a
              key={id}
              href={`#g-${id}`}
              className="px-3 py-1.5 text-sm rounded-full bg-bg-secondary text-text-secondary hover:text-text hover:bg-border transition-colors"
            >
              {label} <span className="opacity-70">{posts.length}</span>
            </a>
          ))}
        </nav>
      )}
      {groups.map(({ id, label, posts }) => (
        <div key={id} className="mb-10">
          <h2 id={`g-${id}`} className="font-heading text-2xl mb-3 scroll-mt-24">
            {label}
          </h2>
          <ul>
            {posts.map((post) => (
              <li key={post.id} className="border-b border-border/60">
                <Link
                  href={`/article/${post.id}`}
                  prefetch={false}
                  className="group flex items-baseline justify-between gap-4 py-3"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere] group-hover:text-accent transition-colors">{post.headline}</span>
                  <span className="shrink-0 text-sm text-text-secondary text-right">
                    <time dateTime={post.day}>{monthDay(post.day)}</time>
                    {post.headline !== post.title && <span className="hidden sm:inline-block w-20">{post.title}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
