import { getAllMeta, getArticle } from './archive';
import { fold, plainText } from './text';

let cache: { id: string; text: string }[] | undefined;

const load = () =>
  (cache ??= getAllMeta().map(({ id, title, headline, tags }) => ({
    id,
    text: ` ${fold(`${title} ${headline} ${tags.join(' ')} ${plainText(getArticle(id)?.content ?? '')}`)}`,
  })));

/** Posts that contain every word, newest first. A word matches from its start: "golf" finds "golfing". */
export function searchText(query: string): string[] {
  const terms = fold(query.slice(0, 100)).trim().split(' ').filter(Boolean).slice(0, 8);
  if (!terms.length) return [];
  return load()
    .filter(({ text }) => terms.every((term) => text.includes(` ${term}`)))
    .map(({ id }) => id);
}
