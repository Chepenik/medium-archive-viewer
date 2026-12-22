import { NextRequest, NextResponse } from 'next/server';
import { getAllMeta } from '../../../lib/archive';
import { API_CACHE_HEADERS } from './cache';

const MAX_LIMIT = 100;

function intParam(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = parseInt(value ?? '', 10);
  return Number.isNaN(parsed) ? fallback : Math.min(max, Math.max(min, parsed));
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const all = getAllMeta();
    const limit = intParam(searchParams.get('limit'), 20, 1, MAX_LIMIT);
    const offset = intParam(searchParams.get('offset'), 0, 0, all.length);

    return NextResponse.json(
      {
        articles: all.slice(offset, offset + limit).map((article) => article.source),
        total: all.length,
        hasMore: offset + limit < all.length,
      },
      { headers: API_CACHE_HEADERS },
    );
  } catch (error) {
    console.error('Error reading articles:', error);
    return NextResponse.json({ error: 'Failed to read articles' }, { status: 500 });
  }
}
