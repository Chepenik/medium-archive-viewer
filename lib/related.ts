import { type ArticleMeta, getAllMeta, getArticle } from './archive';
import { plainText } from './text';

/** Related posts, by the uncommon words two posts share (TF-IDF, cosine similarity). */

const TERMS_PER_POST = 60;

const wordsOf = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\p{M}'’]/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 2 && word.length < 25 && !/^\d+$/.test(word));

let cache: { all: ArticleMeta[]; vectors: Map<string, [string, number][]>; postings: Map<string, [number, number][]> } | undefined;

function load() {
  if (cache) return cache;
  const all = getAllMeta();
  const counts = all.map((article) => {
    const count = new Map<string, number>();
    for (const word of wordsOf(`${article.headline} ${article.tags.join(' ')} ${plainText(getArticle(article.id)?.content ?? '')}`)) {
      count.set(word, (count.get(word) ?? 0) + 1);
    }
    for (const word of ['conor', 'chepenik', 'jay', 'day']) count.delete(word);
    return count;
  });
  const documents = new Map<string, number>();
  for (const count of counts) for (const word of count.keys()) documents.set(word, (documents.get(word) ?? 0) + 1);

  const vectors = new Map<string, [string, number][]>();
  const postings = new Map<string, [number, number][]>();
  counts.forEach((count, i) => {
    const weighted = [...count]
      .filter(([word]) => documents.get(word)! > 1 && documents.get(word)! < all.length * 0.25)
      .map(([word, n]): [string, number] => [word, (1 + Math.log(n)) * Math.log(all.length / documents.get(word)!)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, TERMS_PER_POST);
    const length = Math.hypot(...weighted.map(([, weight]) => weight)) || 1;
    const vector = weighted.map(([word, weight]): [string, number] => [word, weight / length]);
    vectors.set(all[i].id, vector);
    for (const [word, weight] of vector) {
      if (!postings.has(word)) postings.set(word, []);
      postings.get(word)!.push([i, weight]);
    }
  });
  cache = { all, vectors, postings };
  return cache;
}

/** The words that set a post apart from the rest of the archive, for search. */
export const getKeywords = (id: string, limit = 24): string[] =>
  (load().vectors.get(id) ?? []).slice(0, limit).map(([word]) => word);

export function getRelated(id: string, limit = 4): ArticleMeta[] {
  const { all, vectors, postings } = load();
  const scores = new Map<number, number>();
  for (const [word, weight] of vectors.get(id) ?? []) {
    for (const [i, other] of postings.get(word)!) scores.set(i, (scores.get(i) ?? 0) + weight * other);
  }
  const related = [...scores]
    .filter(([i]) => all[i].id !== id)
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .map(([i]) => all[i]);
  // A post of one or two common words matches nothing, so fall back to its neighbours in time.
  const position = all.findIndex((article) => article.id === id);
  const nearby = all.slice(Math.max(0, position - 3), position + 4).filter((article) => article.id !== id);
  return [...new Set([...related, ...nearby])].slice(0, limit);
}
