import fs from 'fs';
import path from 'path';
import { headlineOf } from './headline';
import { tagsFor } from './tags';
import { blocksOf, isCaption, isFurniture, isHeading, isSignOff, plainText, truncate } from './text';

/** Server-side access to the medium_archive_* folders (one JSON file per article). */

export interface ArticleSource {
  id: string;
  title: string;
  createdAt: string;
  tags: string[];
  url: string;
  wordCount?: number;
  readingTime?: number;
  claps?: number;
  voters?: number;
}

export interface ArticleMeta {
  id: string;
  /** As published, which is "Day N" for almost every post. */
  title: string;
  /** What the post is about, in its own words. Same as the title when that already says it. */
  headline: string;
  /** The block of the post the headline was written in, when Conor gave it a title of its own. */
  titleBlock: string | null;
  tags: string[];
  url: string;
  /** Full UTC timestamp. */
  publishedAt: string;
  /** Calendar day (YYYY-MM-DD) in Conor's timezone. */
  day: string;
  excerpt: string;
  words: number;
  minutes: number;
  /** The archived record without its content, exactly as stored. */
  source: ArticleSource;
}

export interface Article extends ArticleMeta {
  content: string;
}

export const PAGE_SIZE = 20;

const ID_PATTERN = /^[A-Za-z0-9_-]+$/;
// Demo records that live in the archive folders but are not real articles.
const EXCLUDED_IDS = new Set(['sample']);

const isPublicId = (id: string) => ID_PATTERN.test(id) && !EXCLUDED_IDS.has(id);

function archiveFolders(): string[] {
  return fs
    .readdirSync(process.cwd(), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('medium_archive_'))
    .map((entry) => path.join(process.cwd(), entry.name));
}

/** "YYYY-MM-DD HH:mm:ss" values from the Medium API are UTC but carry no zone. */
function toIso(createdAt: string): string {
  const value = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(createdAt)
    ? `${createdAt.replace(' ', 'T')}Z`
    : createdAt;
  return new Date(value).toISOString();
}

// Posts usually go up in the evening US Eastern time, so the UTC day is often one
// ahead of the date Conor signs the post with. en-CA formats as YYYY-MM-DD.
const easternDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Summary from the body: skips headings, images, captions, embeds and sign-offs. */
function makeExcerpt(content: string, title: string, fallback: string, max = 200): string {
  const parts: string[] = [];
  let length = 0;
  for (const block of blocksOf(content)) {
    if (isFurniture(block) || isHeading(block) || isCaption(block)) continue;
    const text = plainText(block);
    if (text === plainText(title) || isSignOff(text)) continue;
    parts.push(text);
    length += text.length + 1;
    if (length > max) break;
  }
  return truncate(parts.join(' ') || fallback, max);
}

function parse(json: string): Article {
  const { content = '', ...source } = JSON.parse(json) as ArticleSource & { content?: string };
  const title = source.title.trim();
  const publishedAt = toIso(source.createdAt);
  const day = easternDay.format(new Date(publishedAt));
  const words = source.wordCount || content.trim().split(/\s+/).length;
  const headline = headlineOf(title, content);
  return {
    id: source.id,
    title,
    headline: headline.text,
    titleBlock: headline.titleBlock,
    tags: tagsFor(source.id, source.tags ?? []),
    url: source.url,
    publishedAt,
    day,
    excerpt: makeExcerpt(content, title, `${title}, written by Conor Chepenik on ${day}.`),
    words,
    minutes: Math.max(1, Math.round(source.readingTime || words / 200)),
    source,
    content,
  };
}

let cache: { all: ArticleMeta[]; position: Map<string, number> } | undefined;

function load() {
  if (cache) return cache;
  const byId = new Map<string, ArticleMeta>();
  for (const folder of archiveFolders()) {
    for (const file of fs.readdirSync(folder)) {
      if (!file.endsWith('.json')) continue;
      const id = file.slice(0, -'.json'.length);
      if (!isPublicId(id) || byId.has(id)) continue;
      try {
        const { content: _content, ...meta } = parse(fs.readFileSync(path.join(folder, file), 'utf-8'));
        // The filename is what URLs resolve to, so it wins over the id in the record.
        byId.set(id, { ...meta, id });
      } catch (error) {
        console.error(`Skipping unreadable article ${file}:`, error);
      }
    }
  }
  const all = [...byId.values()].sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id),
  );
  // A few drafts were posted more than once with the same opening.
  const seen = new Map<string, number>();
  const opening = (article: ArticleMeta) => article.excerpt.slice(0, 100);
  for (const article of all) seen.set(opening(article), (seen.get(opening(article)) ?? 0) + 1);
  for (const article of all) {
    if (seen.get(opening(article))! > 1) article.excerpt = truncate(`${article.title}: ${article.excerpt}`, 200);
  }
  cache = { all, position: new Map(all.map((article, index) => [article.id, index])) };
  return cache;
}

/** Every article, newest first, without content. */
export function getAllMeta(): ArticleMeta[] {
  return load().all;
}

export function getArticle(id: string): Article | null {
  if (!isPublicId(id)) return null;
  for (const folder of archiveFolders()) {
    const file = path.join(folder, `${id}.json`);
    if (fs.existsSync(file)) return { ...parse(fs.readFileSync(file, 'utf-8')), id };
  }
  return null;
}

/** Chronological neighbours: `prev` is older, `next` is newer. */
export function getNeighbours(id: string): { prev: ArticleMeta | null; next: ArticleMeta | null } {
  const { all, position } = load();
  const index = position.get(id);
  if (index === undefined) return { prev: null, next: null };
  return { prev: all[index + 1] ?? null, next: all[index - 1] ?? null };
}

export function getPageCount(): number {
  return Math.max(1, Math.ceil(getAllMeta().length / PAGE_SIZE));
}

export function getPage(page: number): ArticleMeta[] {
  return getAllMeta().slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}

/** Years with posts, newest first. */
export function getYears(): string[] {
  return [...new Set(getAllMeta().map(({ day }) => day.slice(0, 4)))];
}

/** "Keep Dating Your Wife (Day 1591)": what the post is about first, then its number. */
export const fullTitle = ({ title, headline }: Pick<ArticleMeta, 'title' | 'headline'>) =>
  headline === title ? title : `${headline} (${title})`;
