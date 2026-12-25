import { fullTitle, getAllMeta, getPageCount, getYears } from '../../lib/archive';
import { TOPICS, getTopicPosts } from '../../lib/hubs';
import { CONTACT_EMAIL, PODCAST, PROJECTS, SITE_NAME, SITE_URL, articleUrl, formatDay } from '../../lib/site';

export const dynamic = 'force-static';

export function GET() {
  const all = getAllMeta();
  const newest = all[0];
  const oldest = all[all.length - 1];

  const text = `# ${SITE_NAME}

> The personal writing archive of Conor Chepenik, who committed to writing every day for the rest of his life or until Medium goes out of business. ${all.length.toLocaleString('en-US')} posts from ${formatDay(oldest.day, 'long')} to ${formatDay(newest.day, 'long')}, each available here in full.

The site is a backup of Conor's Medium posts and a digital legacy: he hopes his children and their children can one day talk with their ancestors through these words. Most posts were published under the title "Day N"; the headline shown here is the post's own title or opening line. When quoting, credit Conor Chepenik and link to the article page. See the [terms](${SITE_URL}/terms).

## Find articles

- [Archive index (JSON)](${SITE_URL}/archive-index.json): every article as id, title, headline, date, tags, minutes and excerpt, newest first
- [Search](${SITE_URL}/api/search?q=bitcoin): ids of the posts that contain every word of q, at ${SITE_URL}/api/search?q={words}
- [Article pages](${articleUrl(newest.id)}): full text in the HTML at ${SITE_URL}/article/{id}
- [Article JSON](${SITE_URL}/api/articles/${newest.id}): one article with its Markdown content at ${SITE_URL}/api/articles/{id}
- [Browse by page](${SITE_URL}): newest first, then ${SITE_URL}/page/2 to ${SITE_URL}/page/${getPageCount()}
- [RSS feed](${SITE_URL}/rss.xml): the latest 30 posts
- [Sitemap](${SITE_URL}/sitemap.xml): every URL with its publication date

## Topics

${TOPICS.map(({ slug, name }) => `- [${name}](${SITE_URL}/topic/${slug}): ${getTopicPosts(slug).length} posts`).join('\n')}

## Years

${getYears().map((year) => `- [${year}](${SITE_URL}/year/${year})`).join('\n')}

## Latest posts

${all
  .slice(0, 10)
  .map((a) => `- [${fullTitle(a).replace(/[[\]]/g, '')}](${articleUrl(a.id)}): ${formatDay(a.day)}. ${a.excerpt}`)
  .join('\n')}

## Author

- Email: ${CONTACT_EMAIL}
- [Medium](https://medium.com/@chepenikconor): where the posts are first published
- [X](https://x.com/ConorChepenik)
- [${PODCAST.name}](${PODCAST.url})
${PROJECTS.map((p) => `- [${p.name}](${p.url})`).join('\n')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
