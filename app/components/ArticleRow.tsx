import Link from 'next/link';
import { formatDay } from '../../lib/site';

export interface RowArticle {
  id: string;
  title: string;
  date: string;
  tags: string[];
  minutes: number;
}

export function ArticleRow({ article }: { article: RowArticle }) {
  return (
    <Link
      href={`/article/${article.id}`}
      prefetch={false}
      className="group block py-5 border-b border-border/50 hover:border-border transition-colors duration-200"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <h2 className="font-heading text-xl group-hover:text-accent transition-colors duration-200">
          {article.title}
        </h2>
        <div className="flex items-center gap-4 text-sm text-text-muted shrink-0">
          <time dateTime={article.date}>{formatDay(article.date)}</time>
          <span>{article.minutes} min read</span>
        </div>
      </div>

      {article.tags.length > 0 && (
        <div className="flex gap-2 mt-2">
          {article.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-xs text-text-muted">
              #{tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
