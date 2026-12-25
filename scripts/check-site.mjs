#!/usr/bin/env node
// End-to-end check of the production build: crawls every page over HTTP the way a
// search engine would. Run `npm run build` first, then `npm run test:e2e`.
// Usage: node scripts/check-site.mjs [--url http://localhost:3000] [--baseline old-sitemap.xml]
// Writes e2e-report.json. Exits 1 if anything below has gone wrong.
//
// Ways this site can fail:
//  1. A post in medium_archive_* has no page, or is missing from the sitemap or the index.
//  2. A URL that used to exist is gone (pass the old sitemap as --baseline).
//  3. A page in the sitemap does not answer 200, or an internal link is broken.
//  4. Two pages share a title or a description, or a title says only "Day N".
//  5. A headline contains words that are not in the post.
//  6. A canonical is missing or points elsewhere, or a page is marked noindex.
//  7. A page has no <h1>, or more than one.
//  8. Part of a post's text is missing from its page.
//  9. A post is more than 3 clicks from the home page.
// 10. A post has no related posts, or is related to itself.
// 11. A topic page is thin, or lists the same post twice.
// 12. Structured data is missing or does not parse.
// 13. A post loads a full-size original from Medium's image server.
// 14. The JSON copies of posts can be indexed as duplicates.
// 15. The stylesheet is built without the site's own colours and article typography.
// 16. Search does not find a post by words that are only in its text.
// 17. A page has no link to the privacy policy, the terms or the contact email.
// 18. A page shows any other email address, outside the text of a post.
// 19. A picture is requested in a way that lets Medium set a cookie, against the privacy policy.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://chepsblog.com';
const EMAIL = 'binmucker@proton.me';
const PORT = 4319;
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const base = (option('--url') ?? `http://localhost:${PORT}`).replace(/\/$/, '');

const problems = new Map();
const fail = (check, detail) => problems.set(check, [...(problems.get(check) ?? []), detail]);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
    return String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  });
/** Letters and digits only, so markup, quotes and spacing never cause a mismatch. */
const letters = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const pageText = (html) => letters(decode(html.replace(/<[^>]*>/g, '')));
const stripLinks = (md) =>
  md
    .replace(/!\[(?:[^\[\]]|\[[^\]]*\]\([^)]*\))*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ');

async function get(route) {
  const response = await fetch(base + route, { redirect: 'manual', signal: AbortSignal.timeout(30_000) });
  return { status: response.status, headers: response.headers, body: await response.text() };
}

async function pool(items, size, work) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) await work(queue.shift());
    }),
  );
}

function readArchive() {
  const posts = new Map();
  for (const dir of fs.readdirSync('.').filter((d) => d.startsWith('medium_archive_')).sort()) {
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'sample.json')) {
      const id = file.slice(0, -5);
      if (!posts.has(id)) posts.set(id, JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')));
    }
  }
  return posts;
}

const sitemapRoutes = (xml) =>
  [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => decode(m[1]).replace(SITE, '') || '/');

function checkPost(id, post, page, indexed) {
  const route = `/article/${id}`;
  const shown = pageText(/<h1[\s\S]*<\/main>/.exec(page.body)?.[0] ?? '');
  for (const block of post.content.replace(/^```[\s\S]*?^```\s*$/gm, '\n\n').split(/\n\s*\n/)) {
    if (/^\s*(!\[|<|\||>)/.test(block)) continue;
    // Up to the first address or code: those are shown differently on purpose.
    const text = letters(stripLinks(block).replace(/^\s*\d+\.\s/gm, ' ').split(/https?:|`/)[0]);
    if (text && !shown.includes(text.slice(0, 60))) {
      fail('8 text missing from page', `${route}: ${block.trim().slice(0, 80)}`);
    }
  }
  const headline = letters((indexed?.headline ?? '').replace(/…$/, ''));
  if (!headline) fail('4 no headline', route);
  else if (!letters(stripLinks(`${post.title} ${post.content}`)).includes(headline)) {
    fail('5 headline not in post', `${route}: ${indexed.headline}`);
  }
  const html = page.body.replace(/<script[\s\S]*?<\/script>/g, '');
  // GIFs stay as they are, because resizing can stop them moving.
  if (/<img[^>]*src="https:\/\/miro\.medium\.com\/[01]\*(?![^"]*\.gif")/.test(html)) fail('13 full-size image', route);
  const related = /<section[^>]*id="related"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
  const ids = [...related.matchAll(/href="\/article\/([^"]+)"/g)].map((m) => m[1]);
  if (new Set(ids).size < 3) fail('10 too few related posts', route);
  if (ids.includes(id)) fail('10 related to itself', route);
}

async function crawl() {
  const posts = readArchive();
  const routes = sitemapRoutes((await get('/sitemap.xml')).body);
  const listed = new Set(routes);
  const index = new Map(JSON.parse((await get('/archive-index.json')).body).map((a) => [a.id, a]));

  if (routes.length !== listed.size) fail('1 duplicate URL in sitemap', routes.length - listed.size);
  for (const id of posts.keys()) {
    if (!listed.has(`/article/${id}`)) fail('1 post missing from sitemap', id);
    if (!index.has(id)) fail('1 post missing from index', id);
  }
  const baseline = option('--baseline');
  const old = baseline ? sitemapRoutes(fs.readFileSync(baseline, 'utf8')) : [];
  for (const route of old) if (!listed.has(route)) fail('2 old URL gone', route);

  const pages = new Map();
  await pool(listed, 12, async (route) => pages.set(route, await get(route)));

  const titles = new Map();
  const descriptions = new Map();
  const links = new Map();
  for (const [route, page] of pages) {
    if (page.status !== 200) {
      fail('3 not 200', `${route} ${page.status}`);
      continue;
    }
    const read = (pattern) => decode(pattern.exec(page.body)?.[1] ?? '');
    const title = read(/<title>([\s\S]*?)<\/title>/);
    const description = read(/<meta name="description" content="([^"]*)"/);
    titles.set(title, [...(titles.get(title) ?? []), route]);
    descriptions.set(description, [...(descriptions.get(description) ?? []), route]);
    if (/^Day [\d,]+( \||$)/.test(title)) fail('4 title says only Day N', `${route}: ${title}`);
    if (!title || !description) fail('4 no title or description', route);
    const canonical = read(/<link rel="canonical" href="([^"]*)"/).replace(SITE, '') || '/';
    if (canonical !== route) fail('6 canonical', `${route} -> ${canonical}`);
    const robots = `${read(/<meta name="robots" content="([^"]*)"/)} ${page.headers.get('x-robots-tag') ?? ''}`;
    if (robots.includes('noindex')) fail('6 noindex', route);
    const h1 = page.body.match(/<h1[\s>]/g)?.length ?? 0;
    if (h1 !== 1) fail('7 h1 count', `${route}: ${h1}`);

    const data = [...page.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    try {
      const parsed = data.map((m) => JSON.parse(m[1]));
      if (route.startsWith('/article/') && !parsed.some((d) => d['@type'] === 'BlogPosting' && d.headline)) {
        fail('12 no BlogPosting', route);
      }
    } catch {
      fail('12 invalid JSON-LD', route);
    }

    const html = page.body.replace(/<script[\s\S]*?<\/script>/g, '');
    for (const needed of ['href="/privacy"', 'href="/terms"', `href="mailto:${EMAIL}"`]) {
      if (!html.includes(needed)) fail('17 footer link missing', `${route}: ${needed}`);
    }
    const around = decode(html.replace(/<article>[\s\S]*<\/article>/, ''));
    for (const [address] of around.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi)) {
      if (address !== EMAIL && !/\.(png|jpe?g|webp|gif)$/i.test(address)) fail('18 other email shown', `${route}: ${address}`);
    }
    for (const [tag] of html.matchAll(/<img[^>]*>/g)) {
      if (!/crossorigin/i.test(tag)) fail('19 picture may set a cookie', route);
    }
    links.set(route, new Set([...html.matchAll(/<a\b[^>]*\bhref="(\/[^"#]*)(?:#[^"]*)?"/g)].map((m) => decode(m[1]))));
    if (route.startsWith('/topic/')) {
      const listing = /<section[^>]*id="posts"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
      const ids = [...listing.matchAll(/href="(\/article\/[^"]+)"/g)].map((m) => m[1]);
      if (ids.length < 15) fail('11 thin topic', `${route}: ${ids.length}`);
      if (new Set(ids).size !== ids.length) fail('11 topic repeats a post', route);
    }
    const id = /^\/article\/(.+)$/.exec(route)?.[1];
    if (id && posts.has(id)) checkPost(id, posts.get(id), page, index.get(id));
  }
  for (const [title, where] of titles) if (where.length > 1) fail('4 shared title', `${title}: ${where.join(' ')}`);
  for (const [text, where] of descriptions) {
    if (where.length > 1) fail('4 shared description', `${text.slice(0, 60)}: ${where.join(' ')}`);
  }
  if (![...links.keys()].some((route) => route.startsWith('/topic/'))) fail('11 no topic pages', '/topic/*');

  const outside = new Set([...links.values()].flatMap((set) => [...set]).filter((route) => !pages.has(route)));
  await pool(outside, 8, async (route) => {
    const { status } = await get(route);
    if (status !== 200) fail('3 broken internal link', `${route} ${status}`);
  });

  const depth = new Map([['/', 0]]);
  for (const route of depth.keys()) {
    for (const next of links.get(route) ?? []) if (!depth.has(next)) depth.set(next, depth.get(route) + 1);
  }
  const clicks = {};
  for (const id of posts.keys()) {
    const d = depth.get(`/article/${id}`) ?? Infinity;
    clicks[d] = (clicks[d] ?? 0) + 1;
    if (d > 3) fail('9 too many clicks from home', `${id}: ${d}`);
  }

  let searched = 0;
  for (const [id, post] of [...posts].filter((_, i) => i % 60 === 0)) {
    const words = stripLinks(post.content).replace(/https?:\S+|[\w.]*\.\w+/g, ' ').match(/(?<![\p{L}\p{N}_*'’&-])\p{L}{7,}(?=[\s.,!?])/gu)?.slice(-3);
    if (!words) continue;
    searched++;
    const { body } = await get(`/api/search?q=${encodeURIComponent(words.join(' '))}`);
    if (!JSON.parse(body).ids?.includes(id)) fail('16 search misses a post', `${id}: ${words.join(' ')}`);
  }

  const [first] = posts.keys();
  for (const route of [`/api/articles/${first}`, '/archive-index.json']) {
    const { status, headers } = await get(route);
    if (status !== 200) fail('3 not 200', `${route} ${status}`);
    if (!/noindex/.test(headers.get('x-robots-tag') ?? '')) fail('14 JSON can be indexed', route);
  }
  for (const route of ['/rss.xml', '/llms.txt', '/robots.txt']) {
    const { status, body } = await get(route);
    if (status !== 200) fail('3 not 200', `${route} ${status}`);
    if (route !== '/robots.txt' && !body.includes(EMAIL)) fail('17 contact email missing', route);
  }
  if ((await get('/article/not-a-post')).status !== 404) fail('3 unknown post is not 404', '/article/not-a-post');

  const sheets = [...new Set(pages.get('/').body.match(/\/_next\/static\/[^"]+?\.css/g) ?? [])];
  const css = (await Promise.all(sheets.map(async (sheet) => (await get(sheet)).body))).join('');
  for (const name of ['.bg-bg', '.bg-bg-secondary', '.text-text-secondary', '.font-heading', '.prose']) {
    if (!css.includes(`${name}{`)) fail('15 style missing', name);
  }

  return {
    posts: posts.size,
    sitemapUrls: listed.size,
    baselineUrls: old.length || undefined,
    uniqueTitles: titles.size,
    uniqueDescriptions: descriptions.size,
    clicksFromHome: clicks,
    searchesTried: searched,
  };
}

let server;
if (!option('--url')) {
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { stdio: 'ignore' });
  for (let i = 0; ; i++) {
    try {
      await fetch(`${base}/robots.txt`);
      break;
    } catch {
      if (i > 60) throw new Error('next start did not come up; run `npm run build` first');
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}
try {
  const summary = await crawl();
  const failures = Object.fromEntries(
    [...problems].sort().map(([check, list]) => [check, { count: list.length, examples: list.slice(0, 20) }]),
  );
  fs.writeFileSync('e2e-report.json', `${JSON.stringify({ ...summary, failures }, null, 2)}\n`);
  console.log(summary);
  for (const [check, { count, examples }] of Object.entries(failures)) {
    console.log(`FAIL ${check}: ${count}, e.g. ${examples[0]}`);
  }
  console.log(`${problems.size ? 'Failed' : 'All checks passed'}. Report in e2e-report.json`);
  process.exitCode = problems.size ? 1 : 0;
} finally {
  server?.kill();
}
