import { NextRequest, NextResponse } from 'next/server';
import { generateText } from '@/lib/claude';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { title, abstract, categories } = await request.json();

  const systemPrompt = `あなたはAI研究の全体像を把握している専門家です。
特定の論文がAI全体のどの分野・文脈に位置するかを、わかりやすいマップや説明で示します。`;

  const prompt = `以下のAI論文がAI研究全体のどこに位置するか説明してください。

タイトル: ${title}
カテゴリ: ${categories.join(', ')}
内容: ${abstract}

以下の形式でJSONを返してください:
{
  "field": "主な研究分野（例：大規模言語モデル、強化学習、コンピュータビジョン）",
  "subfield": "より細かいサブ分野",
  "aiLandscape": "AI研究全体での位置付けの説明（150〜200字）",
  "relatedTrends": ["関連するトレンド1", "関連するトレンド2", "関連するトレンド3"],
  "predecessors": ["この研究の前提となる重要な先行研究・技術1", "先行研究・技術2"],
  "impact": "この研究が将来のAI発展にどう影響するか（100字程度）",
  "difficultyLevel": 1,
  "difficultyReason": "難易度の理由"
}

difficultyLevelは1〜5で、1=入門、5=最先端の専門知識が必要。`;

  try {
    const text = await generateText(prompt, systemPrompt);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid response format');
    const data = JSON.parse(jsonMatch[0]);
    return NextResponse.json(data);
  } catch (error) {
    console.error('position error:', error);
    return NextResponse.json({ error: 'Failed to generate position analysis' }, { status: 500 });
  }
}
