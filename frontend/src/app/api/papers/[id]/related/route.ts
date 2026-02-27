import { NextRequest, NextResponse } from 'next/server';
import { fetchArxivPapers } from '@/lib/arxiv';
import { generateText } from '@/lib/claude';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { title, abstract, categories } = await request.json();

  try {
    // Extract keywords using Claude
    const keywordPrompt = `以下の論文タイトルとアブストラクトから、arxiv検索に使う英語キーワードを3つ抽出してください。
タイトル: ${title}
内容: ${abstract.slice(0, 500)}

JSONで返してください: {"keywords": ["keyword1", "keyword2", "keyword3"]}`;

    const keywordText = await generateText(keywordPrompt);
    const kwMatch = keywordText.match(/\{[\s\S]*\}/);
    let keywords: string[] = [];
    if (kwMatch) {
      const kw = JSON.parse(kwMatch[0]);
      keywords = kw.keywords || [];
    }

    // Fetch related papers from arxiv using extracted keywords
    const query = keywords.slice(0, 2).join(' ');
    const papers = await fetchArxivPapers(
      categories.length > 0 ? categories.slice(0, 2) : ['cs.AI', 'cs.LG'],
      10,
      query || undefined
    );

    // Filter out the current paper
    const currentId = decodeURIComponent(params.id);
    const related = papers.filter((p) => p.arxivId !== currentId).slice(0, 5);

    return NextResponse.json({ papers: related, keywords });
  } catch (error) {
    console.error('related error:', error);
    return NextResponse.json({ error: 'Failed to fetch related papers' }, { status: 500 });
  }
}
