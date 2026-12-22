#!/usr/bin/env node
// Saves new Medium posts from the public RSS feed (no API key, one request).
// Usage: node scripts/sync-rss.mjs --out <dir> [--have <dir>]... [--feed <file-or-url>]
// Existing posts are never changed. The feed only holds the latest 10 posts, so run it daily.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const all = (flag) => args.flatMap((a, i) => (a === flag && args[i + 1] ? [args[i + 1]] : []));
const out = all('--out')[0];
const feed = all('--feed')[0] ?? 'https://medium.com/feed/@chepenikconor';
if (!out) throw new Error('--out <dir> is required');

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
    return String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  });
const attr = (tag, name) => decode(new RegExp(`\\b${name}="([^"]*)"`, 'i').exec(tag)?.[1] ?? '');

// Keeps surrounding whitespace outside the markers so **bold ** never happens.
const wrap = (mark) => (_, body) => {
  const [, a, text, b] = /^(\s*)([\s\S]*?)(\s*)$/.exec(body);
  return text ? `${a}${mark}${text}${mark}${b}` : body;
};
function inline(html) {
  return decode(
    html
      .replace(/<br\s*\/?>/gi, '  \n')
      .replace(/<em>([\s\S]*?)<\/em>/gi, wrap('*'))
      .replace(/<strong>([\s\S]*?)<\/strong>/gi, wrap('**'))
      .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (m, text) => `[${text}](${attr(m, 'href')})`)
      .replace(/<[^>]+>/g, ''),
  ).trim();
}
function figure(html) {
  const img = /<img\b[^>]*>/i.exec(html)?.[0];
  const caption = inline(/<figcaption>([\s\S]*?)<\/figcaption>/i.exec(html)?.[1] ?? '');
  if (!img) return inline(html);
  const plain = caption.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[[\]\n]/g, ' ');
  const file = attr(img, 'src').split('/').pop();
  const src = /cdn-images-1\.medium\.com/.test(img)
    ? `https://miro.medium.com/v2/resize:fit:1400/${file}`
    : attr(img, 'src');
  return `![${attr(img, 'alt') || plain}](${src})${caption ? `\n\n*${caption}*` : ''}`;
}
export function toMarkdown(html) {
  const blocks = [];
  const re = /<(figure|p|h[1-6]|blockquote|ul|ol|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  for (const [, tag, body] of html.matchAll(re)) {
    const t = tag.toLowerCase();
    if (t === 'figure') blocks.push(figure(body));
    else if (t === 'pre') blocks.push('```\n' + decode(body.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')) + '\n```');
    else if (t === 'blockquote') blocks.push('> ' + inline(body).replace(/\n/g, '\n> '));
    else if (t === 'ul' || t === 'ol')
      for (const [, li] of body.matchAll(/<li>([\s\S]*?)<\/li>/gi)) blocks.push((t === 'ul' ? '- ' : '1. ') + inline(li));
    else if (t[0] === 'h') blocks.push((t === 'h4' ? '### ' : '## ') + inline(body));
    else blocks.push(inline(body));
  }
  return blocks.filter(Boolean).join('\n\n');
}

let xml;
if (/^https?:/.test(feed)) {
  const res = await fetch(feed, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Feed returned HTTP ${res.status}`);
  xml = await res.text();
} else xml = fs.readFileSync(feed, 'utf8');

const field = (item, name) => {
  const v = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`).exec(item)?.[1] ?? '';
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(v);
  return cdata ? cdata[1] : decode(v);
};
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
if (!items.length) throw new Error('No posts in feed; nothing written');

fs.mkdirSync(out, { recursive: true });
const dirs = [out, ...all('--have')];
let added = 0;
for (const item of items) {
  const id = /\/p\/([0-9a-f]{8,14})$/.exec(field(item, 'guid').trim())?.[1];
  const content = toMarkdown(field(item, 'content:encoded'));
  const date = new Date(field(item, 'pubDate'));
  if (!id || !content || Number.isNaN(date.getTime())) {
    console.warn('Skipped an item the script could not read:', field(item, 'title'));
    process.exitCode = 1;
    continue;
  }
  if (dirs.some((d) => fs.existsSync(path.join(d, `${id}.json`)))) continue;
  const wordCount = content.split(/\s+/).length;
  const post = {
    id,
    title: field(item, 'title'),
    createdAt: date.toISOString().replace('.000Z', 'Z'),
    tags: [...item.matchAll(/<category>([\s\S]*?)<\/category>/g)].map((m) =>
      m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')),
    url: field(item, 'link').split('?')[0],
    content,
    wordCount,
    readingTime: Math.max(1, Math.ceil(wordCount / 265)),
  };
  fs.writeFileSync(path.join(out, `${id}.json`), JSON.stringify(post, null, 2) + '\n', { flag: 'wx' });
  console.log(`Added ${post.title} (${id})`);
  added++;
}
console.log(`${added} new, ${items.length} in feed`);
