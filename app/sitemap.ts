import { MetadataRoute } from 'next';
import { getAllMeta, getPage, getPageCount } from '../lib/archive';
import { SITE_URL, articleUrl } from '../lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getAllMeta();
  const lastModified = articles[0]?.publishedAt;

  return [
    { url: SITE_URL, lastModified, changeFrequency: 'daily', priority: 1 },
    ...articles.map((article) => ({
      url: articleUrl(article.id),
      lastModified: article.publishedAt,
      changeFrequency: 'yearly' as const,
      priority: 0.7,
    })),
    ...Array.from({ length: getPageCount() - 1 }, (_, i) => ({
      url: `${SITE_URL}/page/${i + 2}`,
      lastModified: getPage(i + 2)[0]?.publishedAt,
      changeFrequency: 'daily' as const,
      priority: 0.3,
    })),
  ];
}
