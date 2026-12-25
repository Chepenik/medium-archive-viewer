# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A personal Medium article archive with two main components:
1. **Next.js Web Viewer** - Displays archived Medium articles with search and dark mode
2. **Archive Sync Script** - Fetches articles from Medium via the Unofficial Medium API (RapidAPI)

## Common Commands

```bash
# Development
npm run dev          # Start Next.js dev server (http://localhost:3000)
npm run build        # Build for production
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript
npm run test:e2e     # Crawl the production build (run `npm run build` first)

# Sync articles from Medium
node syncMediumArchive.js   # Requires .env with MEDIUM_API_KEY and MEDIUM_USERNAME

# Prepare data for ML fine-tuning (requires Python venv)
python prepare_medium_data.py --in_dir medium_archive --out_dir my_medium_dataset
```

## Architecture

### Data Flow
- `syncMediumArchive.js` fetches articles from Medium API → saves JSON files to `medium_archive_*/` folders
- `lib/archive.ts` reads all `medium_archive_*/` folders → every page, feed and index is prerendered at build time, so new articles need a rebuild
- Articles stored as individual JSON files distributed across folders (max 900 per folder for GitHub performance)
- When syncing, new articles auto-save to the first folder with room, or create a new folder

### Key Files
- `lib/archive.ts` - Server-side article loader (metadata, excerpts, paging); `lib/site.ts` - site constants and links
- `lib/headline.ts` - Says what a "Day N" post is about: its own bold title, or its opening sentence. Never invented
- `lib/hubs.ts` - Topic pages and which posts belong to them; `lib/related.ts` - related posts; `lib/search.ts` - full-text search
- `lib/body.ts` - Display-only changes to a post (smaller images, no repeated title). Archived files are never edited
- `lib/topics.json` - Hand-checked topics by post id. Keep identical to the copy in the binmucker.com repo
- `app/page.tsx`, `app/page/[page]/page.tsx` - Archive list, via `app/components/ArchiveList.tsx`
- `app/topics`, `app/topic/[slug]`, `app/year/[year]` - Browse pages; they keep every post within 2 clicks of home
- `app/components/ArchiveSearch.tsx` - Client search; loads `/archive-index.json` on first use, then asks `/api/search`
- `app/article/[id]/page.tsx` - Static article page with metadata and JSON-LD
- `app/rss.xml`, `app/llms.txt`, `app/sitemap.ts` - Feeds for readers and crawlers
- `app/privacy`, `app/terms` - Must stay true to what the site does; update them with any new third party, cookie or form
- `scripts/check-site.mjs` - End-to-end check; its header lists what can go wrong
- `app/api/articles/route.ts` - Lists all articles (reads from filesystem)
- `app/api/articles/[id]/route.ts` - Fetches single article by ID
- `syncMediumArchive.js` - Medium API sync script (Node.js, uses axios)
- `prepare_medium_data.py` - Converts archive to HuggingFace Dataset for fine-tuning

### Article JSON Schema
```json
{
  "id": "string",
  "title": "string",
  "createdAt": "ISO date",
  "tags": ["string"],
  "url": "Medium URL",
  "content": "Markdown string",
  "wordCount": "number",
  "readingTime": "number",
  "claps": "number",
  "voters": "number"
}
```

## Environment Variables

Copy `.env.example` to `.env` and set:
- `MEDIUM_API_KEY` - RapidAPI key for medium2.p.rapidapi.com
- `MEDIUM_USERNAME` - Medium username to archive

## Tech Stack
- Next.js 16 (App Router)
- React 19, TypeScript
- Tailwind CSS, next-themes (dark mode)
- react-markdown for article rendering
- date-fns for date formatting
