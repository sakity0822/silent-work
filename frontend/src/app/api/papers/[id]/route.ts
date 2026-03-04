import { NextRequest, NextResponse } from 'next/server';
import { fetchArxivPaper } from '@/lib/arxiv';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  // id may contain dots and slashes, decode it
  const arxivId = decodeURIComponent(params.id);

  try {
    const paper = await fetchArxivPaper(arxivId);
    if (!paper) {
      return NextResponse.json({ error: 'Paper not found' }, { status: 404 });
    }
    return NextResponse.json({ paper });
  } catch (error) {
    console.error('arxiv fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch paper' }, { status: 500 });
  }
}
