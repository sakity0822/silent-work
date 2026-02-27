import { NextRequest, NextResponse } from 'next/server';
import { fetchArxivPapers } from '@/lib/arxiv';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const categories = searchParams.get('categories')?.split(',') || ['cs.AI', 'cs.LG', 'cs.CL', 'cs.CV'];
  const maxResults = parseInt(searchParams.get('max') || '20', 10);
  const query = searchParams.get('q') || undefined;

  try {
    const papers = await fetchArxivPapers(categories, maxResults, query);
    return NextResponse.json({ papers });
  } catch (error) {
    console.error('arxiv fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch papers' }, { status: 500 });
  }
}
