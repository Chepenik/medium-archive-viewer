import { MetadataRoute } from 'next';
import { type ArticleMeta, getAllMeta, getPage, getPageCount, getYears } from '../lib/archive';
import { TOPICS, getTopicPosts } from '../lib/hubs';
import { SITE_URL, articleUrl } from '../lib/site';

/**
 * The last time every page's title, links and structured data changed. Search engines
 * use lastmod to decide what to fetch again, so move this only for a change like that.
 */
const PAGES_CHANGED = '2026-12-25T00:00:00.000Z';

const latest = (posts: ArticleMeta[]) =>
  posts[0] && posts[0].publishedAt > PAGES_CHANGED ? posts[0].publishedAt : PAGES_CHANGED;

export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getAllMeta();
  const page = (path: string, posts: ArticleMeta[], priority: number) => ({
    url: `${SITE_URL}${path}`,
    lastModified: latest(posts),
    priority,
  });

  return [
    page('', articles, 1),
    { url: `${SITE_URL}/privacy`, lastModified: PAGES_CHANGED, priority: 0.1 },
    { url: `${SITE_URL}/terms`, lastModified: PAGES_CHANGED, priority: 0.1 },
    page('/topics', articles, 0.8),
    ...TOPICS.map(({ slug }) => page(`/topic/${slug}`, getTopicPosts(slug), 0.8)),
    ...getYears().map((year) => page(`/year/${year}`, articles.filter(({ day }) => day.startsWith(year)), 0.6)),
    ...articles.map((article) => ({ url: articleUrl(article.id), lastModified: latest([article]), priority: 0.7 })),
    ...Array.from({ length: getPageCount() - 1 }, (_, i) => page(`/page/${i + 2}`, getPage(i + 2), 0.3)),
  ];
}
