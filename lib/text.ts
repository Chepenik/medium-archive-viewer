/** Plain text from the archived Markdown: no markup, links, images or bare URLs. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[(?:[^\[\]]|\[[^\]]*\]\([^)]*\))*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/^\s*(?:[-*+>]|\d+\.)\s+/gm, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!>])/g, '$1')
    .replace(/[*`]|\b_|_\b|~~/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.–—-]+$/, '')}…`;
}

/** The body in blank-line separated blocks, without fenced code. */
export const blocksOf = (content: string) =>
  content
    .replace(/^```[\s\S]*?^```\s*$/gm, '\n\n')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

const same = (a: string, b: string) => {
  const letters = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return letters(a) === letters(b);
};

/** A block that only repeats the post's title, as most archived posts start with. */
export const repeatsTitle = (block: string, title: string) => same(plainText(block.replace(/^#+\s*/, '')), title);

/** Not prose: images, embeds, tables, rules and link cards. */
export const isFurniture = (block: string) => /^(!\[|<|\||-{3,}$|\*{3,}$|>\s*\[\*\*)/.test(block);

/** A paragraph that is entirely italic is a caption. */
export const isCaption = (block: string) => /^(\*(?!\*)[^*]+\*|_[^_]+_)$/.test(block);

/** A line Conor set as a heading, or bolded from start to end. */
export const isHeading = (block: string) => /^(#{1,6}\s.+|\*\*(?!\*)[^*]+\*\*)$/.test(block);

/** Date and name lines that close most posts. */
export const isSignOff = (text: string) => !/[A-Za-z]{2}/.test(text) || /^Conor( Jay)? Chepenik$/i.test(text);

/** For search. Lowercase, no accents or apostrophes: "haagen dazs" finds "Häagen-Dazs". */
export const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\p{M}'’‘]/gu, '')
    .replace(/\.(?=\s|$)|[^\p{L}\p{N}$%&.]+/gu, ' ')
    .toLowerCase();
