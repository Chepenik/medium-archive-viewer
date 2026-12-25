import { type ArticleMeta, getAllMeta, getArticle } from './archive';
import { hasCheckedTopics } from './tags';
import { plainText } from './text';

/**
 * Topic pages. A post joins a topic when it was tagged with it and mentions it, or
 * when a large share of its words are about it. Posts with hand-checked topics
 * (topics.json) go by those alone.
 */
interface Topic {
  slug: string;
  name: string;
  /** Lowercase tags that mean this topic. */
  tags: string[];
  mentions: RegExp;
}

export const TOPICS: Topic[] = [
  {
    slug: 'bitcoin',
    name: 'Bitcoin',
    tags: ['bitcoin', 'btc', 'bitcoinnews', 'bitcoin mining', 'bitcoin news', 'lightning network', 'satoshi nakamoto', 'sats'],
    mentions: /\b(bitcoin\w*|btc|satoshis?|sats|hodl\w*|lightning network)\b/gi,
  },
  {
    slug: 'money',
    name: 'Money',
    tags: ['money', 'fiat', 'inflation', 'finance', 'economics', 'economy', 'debt', 'central banks', 'federal reserve', 'gold'],
    mentions: /\b(money|fiat|inflation\w*|central bank\w*|federal reserve|debt|economy|economics?|monetary|purchasing power)\b/gi,
  },
  {
    slug: 'ai',
    name: 'AI',
    tags: ['ai', 'chatgpt', 'gpt', 'llm', 'artificial intelligence', 'claude', 'openai'],
    mentions: /\b(AI|A\.I\.|AIs|[Cc]hat ?(?:GPT|gpt|Gpt)|GPT-?\w*|LLMs?|[Aa]rtificial [Ii]ntelligence|Claude|Grok|Gemini|OpenAI|Anthropic|Midjourney)\b/g,
  },
  {
    slug: 'faith',
    name: 'Faith',
    tags: ['faith', 'god', 'religion', 'bible', 'jesus', 'jesus christ', 'christianity', 'prayer', 'church'],
    mentions: /\b(god|jesus|christ|bible|prayers?|pray(?:ing|ed)?|faith|church|scripture|gospel|psalms?|holy spirit)\b/gi,
  },
  {
    slug: 'family',
    name: 'Family',
    tags: ['family', 'grandparents', 'dad', 'mom', 'genealogy'],
    mentions: /\b(family|grandparents?|grandma|grandpa|grandfather|grandmother|my (?:dad|mom|mum|father|mother|sisters?|parents|wife|daughter|son))\b/gi,
  },
  {
    slug: 'parenting',
    name: 'Parenting',
    tags: ['parenting', 'children', 'kids', 'fatherhood', 'dad', 'baby', 'daughter'],
    mentions: /\b(parenting|parenthood|fatherhood|becoming a (?:father|dad)|my (?:daughter|son|kids?|children|baby|child|little girl)|toddler|newborn|diapers?)\b/gi,
  },
  {
    slug: 'fitness-and-health',
    name: 'Fitness and health',
    tags: ['running', 'exercise', 'fitness', 'workout', 'marathon', 'health', 'fasting', 'diet', 'sleep'],
    mentions: /\b(went for a run|running|(?:mile|morning) run|marathon|sprints?|workouts?|exercis\w+|gym|push-?ups|pull-?ups|yoga|fasting|calories|nutrition|healthy?)\b/gi,
  },
  {
    slug: 'golf',
    name: 'Golf',
    tags: ['golf'],
    mentions: /\b(golf\w*|birdies?|bogeys?|(?:18|9) holes|driving range|putt(?:ing|s|er)?)\b/gi,
  },
  {
    slug: 'politics',
    name: 'Politics and freedom',
    tags: ['politics', 'democracy', 'war', 'government', 'election', 'freedom', 'constitution', 'trump'],
    mentions: /\b(politic\w*|democra\w*|republicans?|governments?|elections?|trump|biden|congress|senators?|constitution\w*|voters?|voting|freedom)\b/gi,
  },
  {
    slug: 'writing',
    name: 'Writing',
    tags: ['writing', 'writer', 'journaling', 'blogging', 'medium'],
    mentions: /\b(writ(?:e|ing|er|ers|ten)|wrote|journal(?:ing)?|blog(?:ging)?)\b/gi,
  },
  {
    slug: 'coding',
    name: 'Coding',
    tags: ['coding', 'code', 'programming', 'javascript', 'react', 'software', 'web development', 'python'],
    mentions: /\b(coding|javascript|typescript|react|python|software|programm(?:ing|ers?)|github|codepen|full[- ]stack|html|css|vercel|vibe cod\w+)\b/gi,
  },
  {
    slug: 'social-media',
    name: 'Social media and attention',
    tags: ['social media', 'attention', 'twitter', 'facebook', 'instagram', 'tiktok', 'dopamine'],
    mentions: /\b(social media|twitter|instagram|tik ?tok|facebook|algorithms?|dopamine|doom ?scroll\w*|screen time|attention)\b/gi,
  },
  {
    slug: 'gratitude',
    name: 'Gratitude',
    tags: ['gratitude', 'grateful', 'thankful', 'blessed', 'thanksgiving'],
    mentions: /\b(grateful|gratitude|thankful|blessed|blessings?|appreciat\w+)\b/gi,
  },
  {
    slug: 'podcasts',
    name: 'Podcasts',
    tags: ['podcasts', 'podcast', 'podcasting'],
    mentions: /\b(podcast\w*)\b/gi,
  },
  {
    slug: 'nostr',
    name: 'Nostr',
    tags: ['nostr', 'damus', 'zaps'],
    mentions: /\b(nostr\w*|n\.o\.s\.t\.r|zaps?|zapped|damus|npub\w*)\b/gi,
  },
];

let cache: { posts: Map<string, ArticleMeta[]>; topics: Map<string, Topic[]>; focus: Map<string, number> } | undefined;

function load() {
  if (cache) return cache;
  const posts = new Map<string, ArticleMeta[]>(TOPICS.map(({ slug }) => [slug, []]));
  const topics = new Map<string, Topic[]>();
  const focus = new Map<string, number>();
  for (const article of getAllMeta()) {
    const tags = new Set(article.tags.map((tag) => tag.toLowerCase()));
    const text = plainText(getArticle(article.id)?.content ?? '');
    const words = Math.max(1, text.split(' ').length);
    const matched: [Topic, number][] = [];
    for (const topic of TOPICS) {
      const tagged = topic.tags.some((tag) => tags.has(tag));
      const hits = text.match(topic.mentions)?.length ?? 0;
      const percent = (hits / words) * 100;
      const about = hasCheckedTopics(article.id)
        ? tagged
        : (tagged && (hits >= 2 || (hits === 1 && words < 150))) ||
          (hits >= 5 && percent >= 1.6) ||
          (hits >= 3 && percent >= 3);
      if (!about) continue;
      matched.push([topic, percent]);
      posts.get(topic.slug)!.push(article);
      focus.set(`${topic.slug}/${article.id}`, percent);
    }
    topics.set(article.id, matched.sort((a, b) => b[1] - a[1]).map(([topic]) => topic));
  }
  cache = { posts, topics, focus };
  return cache;
}

export const getTopic = (slug: string) => TOPICS.find((topic) => topic.slug === slug);

/** Posts on a topic, newest first. */
export const getTopicPosts = (slug: string): ArticleMeta[] => load().posts.get(slug) ?? [];

/** Topics of a post, the one it talks about most first. */
export const getTopicsOf = (id: string): Topic[] => load().topics.get(id) ?? [];

/** Longer posts Conor gave a title of their own, most about the topic first. */
export function getInDepth(slug: string, limit = 4): ArticleMeta[] {
  const mentions = getTopic(slug)?.mentions;
  const picked = new Map<string, [ArticleMeta, number]>();
  for (const post of getTopicPosts(slug)) {
    if ((!post.titleBlock && post.headline !== post.title) || post.words < 250) continue;
    const named = mentions && post.headline.search(mentions) >= 0 ? 3 : 0;
    const score = (load().focus.get(`${slug}/${post.id}`) ?? 0) + named;
    if (score >= 3 && !picked.has(post.headline)) picked.set(post.headline, [post, score]);
  }
  return [...picked.values()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([post]) => post);
}
