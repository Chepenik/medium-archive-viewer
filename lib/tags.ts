import topics from './topics.json';

/**
 * Tags shown on the site. The archived files keep Medium's originals untouched.
 *
 * topics.json holds hand-checked topics by article id and always wins. Every other
 * post gets its Medium tags tidied: many were typed as a sentence, one word per
 * tag ("Worry", "Is", "Not", "Worth", "It"), and older ones are lowercase slugs.
 */
const TOPICS: Record<string, string[]> = topics;

const FILLER = new Set(
  (
    'a about after all am an and are as at be because been but by can did do does for from get go got had has have he her ' +
    'here him his how i if im in into is it its just let lets me more my myself no not now of off on only or our out say she so some ' +
    'than that the their them then there these they this those to too up us was we were what when where who why ' +
    'will with yes yet you your anon idk'
  ).split(' '),
);

const ACRONYMS = new Set(['ai', 'btc', 'cbdc', 'cia', 'diy', 'etf', 'fbi', 'ftx', 'gpt', 'heloc', 'irs', 'jfk', 'llm', 'nba', 'nfl', 'nft', 'seo', 'uk', 'usa']);

function displayTag(tag: string): string {
  const words = tag.trim().split(/[\s-]+/).filter(Boolean);
  return words
    .map((word) => {
      if (ACRONYMS.has(word.toLowerCase())) return word.toUpperCase();
      return word === word.toLowerCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    })
    .join(' ');
}

export const hasCheckedTopics = (id: string) => Object.hasOwn(TOPICS, id);

export function tagsFor(id: string, original: readonly string[]): string[] {
  if (hasCheckedTopics(id)) return TOPICS[id];
  const tags = new Map<string, string>();
  for (const tag of original) {
    const words = tag.toLowerCase().replace(/['’]/g, '').split(/[\s-]+/).filter(Boolean);
    if (words.every((word) => FILLER.has(word))) continue;
    const shown = displayTag(tag);
    if (!tags.has(shown.toLowerCase())) tags.set(shown.toLowerCase(), shown);
  }
  return [...tags.values()];
}
