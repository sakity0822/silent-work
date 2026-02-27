import { NextRequest, NextResponse } from 'next/server';
import { generateText } from '@/lib/claude';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { title, abstract, categories } = await request.json();

  const systemPrompt = `あなたはAI・機械学習の論文を日本語でわかりやすく解説する専門家です。
研究者でなくても理解できるよう、明確で簡潔な日本語で要約してください。`;

  const prompt = `以下のAI論文を日本語で要約してください。

タイトル: ${title}
カテゴリ: ${categories.join(', ')}
アブストラクト: ${abstract}

以下の形式でJSONを返してください:
{
  "headline": "論文を一言で表すキャッチーな日本語タイトル（20文字以内）",
  "summary": "この論文が何をしたか、なぜ重要かの要約（200〜300字）",
  "keyPoints": ["重要ポイント1", "重要ポイント2", "重要ポイント3"],
  "contribution": "この研究の新規性・貢献（100字程度）"
}`;

  try {
    const text = await generateText(prompt, systemPrompt);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid response format');
    const data = JSON.parse(jsonMatch[0]);
    return NextResponse.json(data);
  } catch (error) {
    console.error('summarize error:', error);
    return NextResponse.json({ error: 'Failed to generate summary' }, { status: 500 });
  }
}
