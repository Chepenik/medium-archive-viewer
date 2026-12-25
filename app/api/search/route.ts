import { NextRequest, NextResponse } from 'next/server';
import { searchText } from '../../../lib/search';
import { API_CACHE_HEADERS } from '../articles/cache';

export function GET(request: NextRequest) {
  try {
    const ids = searchText(request.nextUrl.searchParams.get('q') ?? '');
    return NextResponse.json({ ids }, { headers: API_CACHE_HEADERS });
  } catch (error) {
    console.error('Error searching articles:', error);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
