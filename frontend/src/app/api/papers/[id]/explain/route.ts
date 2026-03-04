import { NextRequest, NextResponse } from 'next/server';
import { generateText } from '@/lib/claude';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { title, abstract } = await request.json();

  const systemPrompt = `あなたは中学生にもわかるように難しい概念を説明する先生です。
専門用語は使わず、日常的な例え話を使って説明します。数学や英語の専門用語が出てきたら必ず簡単な言葉に置き換えます。`;

  const prompt = `以下のAI論文を中学生にもわかるように説明してください。

タイトル: ${title}
内容: ${abstract}

以下の形式でJSONを返してください:
{
  "whatIsThis": "これは何をした研究？（中学生向け、2〜3文）",
  "whyImportant": "なぜすごいの？（中学生向け、2〜3文）",
  "analogy": "身近なもので例えると？（日常生活の例え、2〜3文）",
  "keywords": [
    {"term": "専門用語1", "simple": "中学生向けの説明"},
    {"term": "専門用語2", "simple": "中学生向けの説明"},
    {"term": "専門用語3", "simple": "中学生向けの説明"}
  ],
  "funFact": "この研究の面白いところ・驚くところ（1〜2文）"
}`;

  try {
    const text = await generateText(prompt, systemPrompt);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid response format');
    const data = JSON.parse(jsonMatch[0]);
    return NextResponse.json(data);
  } catch (error) {
    console.error('explain error:', error);
    return NextResponse.json({ error: 'Failed to generate explanation' }, { status: 500 });
  }
}
