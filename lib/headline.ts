import { blocksOf, isCaption, isFurniture, isHeading, isSignOff, plainText, repeatsTitle, truncate } from './text';

/**
 * Nearly every post is titled "Day N", which tells a reader or a search engine
 * nothing. The headline says what the post is about in the post's own words:
 * the title Conor wrote inside the post if there is one, otherwise its opening
 * sentence. Nothing is ever made up.
 */
export interface Headline {
  text: string;
  /** The block it came from, when Conor wrote it as a title at the top of the post. */
  titleBlock: string | null;
}

const MAX = 68;
const SECTION_LABEL = /^(introduction|intro|tl;?dr|summary|conclusion|abstract|outline|draft|update|chapter|part|step)\b.{0,12}$/i;
const FILLER = new Set(
  (
    'a about ahh ah all alright am an and anon another are as at be been boom but by damn day do for friday from get go going good got gm had ' +
    'happy has have he hello her hey hi him his how i if in is it its just let lets lfg lol man me medium monday my night no not now of oh ok ' +
    'okay on one or our out post pumped saturday she short so some sunday super than that the their them then there these they this thursday ' +
    'time to today todays tonight too tuesday up us very was we wednesday well were what when which who will with wow yes yesterday yo you your'
  ).split(' '),
);

// Fine inside a diary entry, wrong as a page title in search results.
const PRIVATE = /\b(wet dream|sex\w*|porn\w*|masturbat\w*|nude|naked|horny|boner|fuck\w*|shit\w*|bullshit|bitch\w*|asshole\w*|dick|pussy|cunt|retard\w*|cum|suicid\w*|rape\w*)\b/i;
// Says nothing without the picture or tweet it points at.
const POINTS_ELSEWHERE = /^(this|that|these|those)('s| is| was| are| tweet| video| post| quote| clip| one| picture| photo| image| meme| might| may)\b|\b(the|tweets?|video|image|picture|quote) (above|below)\b/i;
const DAY_LABEL = /^day\s*#?\s*[\d,]+\W*$/i;

const DANGLING = /(?:\s(?:a|an|the|and|or|to|of|for|in|on|at|by|with|my|his|her|our|your|their|its|it['’]s|is|are|as|from|that|be|some)){1,3}…$/i;

const says = (text: string) =>
  new Set(
    text
      .toLowerCase()
      .replace(/['’]/g, '')
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length > 1 && !FILLER.has(word)),
  ).size;

const sentences = (text: string) =>
  text.match(/[^.!?…]*(?:[.!?…]+(?![\s"”')\]]|$)[^.!?…]*)*(?:[.!?…]+["”')\]]*|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [];

/** Shorten at a natural pause when there is one, so it never reads as chopped. */
function shorten(sentence: string): string {
  const text = sentence.replace(/[.,;:\s]+$/, '');
  if (text.length <= MAX) return text;
  // "and" often joins two names, so a bare one only counts late in the line.
  const late = /\sand\s/g;
  const pauses = [...text.slice(0, MAX).matchAll(/[,;:]\s|\s[-–—]\s|\s\(|\s(?=(?:and (?:I|it|he|she|they|we|you|my|the|then|now|was|had|got|there|that)|but|because|so|which|while|when|where|after|before|since|although|though|if)\s)/g)];
  const ends = [
    ...pauses.filter((m) => m.index >= 32),
    ...[...text.slice(0, MAX).matchAll(late)].filter((m) => m.index >= 44),
  ].map((m) => m.index);
  if (ends.length) return `${text.slice(0, Math.max(...ends)).replace(/[\s,;:–—-]+$/, '')}…`;
  return truncate(text, MAX).replace(DANGLING, '…');
}

export function headlineOf(title: string, content: string): Headline {
  if (!DAY_LABEL.test(title)) return { text: title, titleBlock: null };
  const prose: string[] = [];
  for (const block of blocksOf(content)) {
    if (repeatsTitle(block, title) || isFurniture(block) || isCaption(block)) continue;
    const text = plainText(block.replace(/^#+\s*/, ''));
    if (isSignOff(text) || DAY_LABEL.test(text)) continue;
    if (isHeading(block)) {
      if (prose.length === 0 && text.length <= 110 && says(text) >= 1 && !SECTION_LABEL.test(text) && !PRIVATE.test(text)) {
        return { text: text.replace(/[:\s]+$/, ''), titleBlock: block };
      }
      continue;
    }
    prose.push(text);
    if (prose.length === 4) break;
  }
  const openers = prose.flatMap(sentences).slice(0, 6);
  const fit = openers.filter((s) => !PRIVATE.test(s) && !/^\p{Ll}/u.test(s));
  const best =
    fit.find((s) => s.length >= 20 && says(s) >= 3 && !POINTS_ELSEWHERE.test(s)) ??
    fit.find((s) => says(s) >= 2) ??
    fit[0] ??
    openers.find((s) => !PRIVATE.test(s));
  return { text: best ? shorten(best) : title, titleBlock: null };
}
