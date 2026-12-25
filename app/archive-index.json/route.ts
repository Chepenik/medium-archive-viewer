import { getAllMeta } from '../../lib/archive';
import { getKeywords } from '../../lib/related';
import { truncate } from '../../lib/text';

export const dynamic = 'force-static';

/** Compact metadata for every article. The home page search downloads it on first use. */
export function GET() {
  return Response.json(
    getAllMeta().map(({ id, title, headline, day, tags, minutes, excerpt }) => ({
      id,
      title,
      headline,
      date: day,
      tags,
      minutes,
      excerpt: truncate(excerpt, 160),
      keywords: getKeywords(id),
    })),
  );
}
