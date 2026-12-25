import type { Article } from './archive';
import { blocksOf, isFurniture, isHeading, repeatsTitle } from './text';

/** Only for display: the archived files are never changed. */

/** Medium's image server resizes on request. Many originals are several megabytes. */
export function photo(src: string, width: number, format = 'format:webp/'): string {
  const file = /^https:\/\/miro\.medium\.com\/(?:.*\/)?([01]\*[^/]+)$/.exec(src)?.[1];
  // Resizing can drop the frames of a GIF.
  if (!file || /\.gif$/i.test(file)) return src;
  return `https://miro.medium.com/v2/resize:fit:${width}/${format}${file}`;
}

export const firstPhoto = (content: string) => content.match(/\]\((https:\/\/miro\.medium\.com\/[^\s)]+)\)/)?.[1];

/** Links that can earn Conor something. Search engines ask for these to be marked. */
export const isReferral = (href = '') =>
  /^https?:\/\/(www\.)?amzn\.to\/|[?&]tag=chepenik-20\b|[?&]referral(_?code)?=|venice\.ai\/chat\?ref=|\/referral\?|^https?:\/\/stacker\.news\/r\//i.test(href);

/** Whether the post opens with a picture, which should then load first. */
export const opensWithPhoto = (body: string) => /^\s*!\[/.test(body);

/** Embeds were archived as raw iframe tags, which Markdown prints as text. Link to the source instead. */
function linkEmbeds(content: string): string {
  return content.replace(/^<iframe\b[^>]*?\bsrc="([^"]+)"[^>]*>(?:\s*<\/iframe>)?[ \t]*$/gm, (tag, src: string) => {
    try {
      const embed = new URL(src.replace(/&amp;/g, '&'));
      const target = new URL(embed.searchParams.get('url') ?? embed.href);
      if (!/^https?:$/.test(target.protocol)) return tag;
      return `[View embedded content on ${target.hostname.replace(/^www\./, '')}](<${target.href}>)`;
    } catch {
      return tag;
    }
  });
}

/** Whether the page can show the post's own title as its heading, instead of further down. */
export const showsOwnTitle = ({ titleBlock }: Article) => titleBlock !== null && !titleBlock.includes('](');

/** The post without lines the page heading already shows: "# Day N", and its own title. */
export function bodyOf(article: Article): string {
  let body = article.content;
  for (const block of blocksOf(body)) {
    if (repeatsTitle(block, article.title)) body = body.replace(block, () => '');
    else if (!isFurniture(block) && !isHeading(block)) break;
  }
  if (showsOwnTitle(article)) body = body.replace(article.titleBlock!, () => '');
  return linkEmbeds(body).trim();
}
