import Link from 'next/link';
import { formatDay } from '../../lib/site';

export interface RowArticle {
  id: string;
  title: string;
  headline: string;
  date: string;
  tags: string[];
  minutes: number;
  excerpt?: string;
}

export function ArticleRow({ article }: { article: RowArticle }) {
  const numbered = article.headline !== article.title;
  return (
    <Link
      href={`/article/${article.id}`}
      prefetch={false}
      className="group block py-5 border-b border-border/60 hover:border-border transition-colors duration-200"
    >
      <div className="flex flex-wrap items-baseline gap-x-3 text-sm text-text-secondary">
        {numbered && <span className="font-medium text-accent">{article.title}</span>}
        <time dateTime={article.date}>{formatDay(article.date)}</time>
        <span>{article.minutes} min read</span>
      </div>
      <h2 className="font-heading text-xl mt-1 [overflow-wrap:anywhere] group-hover:text-accent transition-colors duration-200">
        {article.headline}
      </h2>
      {article.excerpt && <p className="mt-1 text-base text-text-secondary line-clamp-2">{article.excerpt}</p>}
      {article.tags.length > 0 && (
        <div className="flex flex-wrap gap-x-3 mt-1.5">
          {article.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-sm text-text-secondary">
              #{tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
