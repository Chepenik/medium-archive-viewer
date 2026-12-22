import { NextResponse } from 'next/server';
import { getArticle } from '../../../../lib/archive';
import { API_CACHE_HEADERS } from '../cache';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const article = getArticle((await params).id);
    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }
    return NextResponse.json(
      { ...article.source, content: article.content },
      { headers: API_CACHE_HEADERS },
    );
  } catch (error) {
    console.error('Error reading article:', error);
    return NextResponse.json({ error: 'Failed to read article' }, { status: 500 });
  }
}
