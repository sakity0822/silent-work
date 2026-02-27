'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface Paper {
  id: string;
  arxivId: string;
  title: string;
  authors: string[];
  abstract: string;
  published: string;
  updated: string;
  categories: string[];
  pdfUrl: string;
  absUrl: string;
}

interface Summary {
  headline: string;
  summary: string;
  keyPoints: string[];
  contribution: string;
}

interface Explanation {
  whatIsThis: string;
  whyImportant: string;
  analogy: string;
  keywords: { term: string; simple: string }[];
  funFact: string;
}

interface Position {
  field: string;
  subfield: string;
  aiLandscape: string;
  relatedTrends: string[];
  predecessors: string[];
  impact: string;
  difficultyLevel: number;
  difficultyReason: string;
}

interface RelatedPaper {
  id: string;
  arxivId: string;
  title: string;
  authors: string[];
  published: string;
  categories: string[];
}

const CATEGORY_LABELS: Record<string, string> = {
  'cs.AI': 'AI全般', 'cs.LG': '機械学習', 'cs.CL': '自然言語処理',
  'cs.CV': '画像認識', 'cs.RO': 'ロボット', 'cs.NE': 'ニューラルネット',
  'stat.ML': '統計ML',
};

const CATEGORY_COLORS: Record<string, string> = {
  'cs.AI': 'bg-purple-100 text-purple-700',
  'cs.LG': 'bg-blue-100 text-blue-700',
  'cs.CL': 'bg-green-100 text-green-700',
  'cs.CV': 'bg-orange-100 text-orange-700',
  'cs.RO': 'bg-red-100 text-red-700',
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ja-JP', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch { return iso; }
}

function DifficultyBar({ level }: { level: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500">難易度</span>
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-2 w-4 rounded-full ${i <= level ? 'bg-indigo-500' : 'bg-gray-200'}`}
          />
        ))}
      </div>
      <span className="text-xs text-gray-500">
        {level <= 1 ? '入門' : level <= 2 ? '基礎' : level <= 3 ? '中級' : level <= 4 ? '上級' : '最先端'}
      </span>
    </div>
  );
}

function Section({
  title, emoji, children, defaultOpen = false
}: {
  title: string; emoji: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-3">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4"
      >
        <span className="flex items-center gap-2 font-semibold text-gray-900 text-sm">
          <span className="text-lg">{emoji}</span>
          {title}
        </span>
        <span className="text-gray-400 text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="px-4 pb-4 border-t border-gray-50">{children}</div>}
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex items-center gap-2 py-3">
      <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      <span className="text-xs text-gray-500">AI分析中...</span>
    </div>
  );
}

export default function PaperDetailPage() {
  const { id } = useParams();
  const arxivId = decodeURIComponent(id as string);

  const [paper, setPaper] = useState<Paper | null>(null);
  const [paperLoading, setPaperLoading] = useState(true);
  const [paperError, setPaperError] = useState<string | null>(null);

  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryLoaded, setSummaryLoaded] = useState(false);

  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainLoaded, setExplainLoaded] = useState(false);

  const [position, setPosition] = useState<Position | null>(null);
  const [positionLoading, setPositionLoading] = useState(false);
  const [positionLoaded, setPositionLoaded] = useState(false);

  const [related, setRelated] = useState<RelatedPaper[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [relatedLoaded, setRelatedLoaded] = useState(false);

  const [showFullAbstract, setShowFullAbstract] = useState(false);

  useEffect(() => {
    async function load() {
      setPaperLoading(true);
      try {
        const res = await fetch(`/api/papers/${encodeURIComponent(arxivId)}`);
        if (!res.ok) throw new Error('Not found');
        const data = await res.json();
        setPaper(data.paper);
      } catch {
        setPaperError('論文の取得に失敗しました');
      } finally {
        setPaperLoading(false);
      }
    }
    load();
  }, [arxivId]);

  async function loadSummary() {
    if (summaryLoaded || !paper) return;
    setSummaryLoading(true);
    try {
      const res = await fetch(`/api/papers/${encodeURIComponent(arxivId)}/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: paper.title, abstract: paper.abstract, categories: paper.categories }),
      });
      const data = await res.json();
      setSummary(data);
      setSummaryLoaded(true);
    } catch {
      console.error('summary failed');
    } finally {
      setSummaryLoading(false);
    }
  }

  async function loadExplanation() {
    if (explainLoaded || !paper) return;
    setExplainLoading(true);
    try {
      const res = await fetch(`/api/papers/${encodeURIComponent(arxivId)}/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: paper.title, abstract: paper.abstract }),
      });
      const data = await res.json();
      setExplanation(data);
      setExplainLoaded(true);
    } catch {
      console.error('explain failed');
    } finally {
      setExplainLoading(false);
    }
  }

  async function loadPosition() {
    if (positionLoaded || !paper) return;
    setPositionLoading(true);
    try {
      const res = await fetch(`/api/papers/${encodeURIComponent(arxivId)}/position`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: paper.title, abstract: paper.abstract, categories: paper.categories }),
      });
      const data = await res.json();
      setPosition(data);
      setPositionLoaded(true);
    } catch {
      console.error('position failed');
    } finally {
      setPositionLoading(false);
    }
  }

  async function loadRelated() {
    if (relatedLoaded || !paper) return;
    setRelatedLoading(true);
    try {
      const res = await fetch(`/api/papers/${encodeURIComponent(arxivId)}/related`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: paper.title, abstract: paper.abstract, categories: paper.categories }),
      });
      const data = await res.json();
      setRelated(data.papers || []);
      setRelatedLoaded(true);
    } catch {
      console.error('related failed');
    } finally {
      setRelatedLoading(false);
    }
  }

  if (paperLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">論文を読み込んでいます...</p>
        </div>
      </div>
    );
  }

  if (paperError || !paper) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-4xl mb-3">😵</p>
          <p className="text-sm text-gray-600 mb-4">{paperError || '論文が見つかりませんでした'}</p>
          <Link href="/papers" className="text-indigo-600 text-sm font-medium">← 一覧に戻る</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/papers" className="text-gray-500 text-lg">←</Link>
          <span className="text-sm font-semibold text-gray-900 truncate flex-1">論文詳細</span>
          <a
            href={paper.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg font-medium"
          >
            PDF
          </a>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">
        {/* Paper meta */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-3">
          {/* Categories */}
          <div className="flex flex-wrap gap-1 mb-3">
            {paper.categories.slice(0, 4).map((cat) => (
              <span
                key={cat}
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[cat] || 'bg-gray-100 text-gray-600'}`}
              >
                {CATEGORY_LABELS[cat] || cat}
              </span>
            ))}
          </div>

          {/* Title */}
          <h1 className="text-base font-bold text-gray-900 leading-snug mb-2">
            {paper.title}
          </h1>

          {/* Authors */}
          <p className="text-xs text-gray-500 mb-1">
            {paper.authors.slice(0, 5).join(', ')}
            {paper.authors.length > 5 && ` 他${paper.authors.length - 5}名`}
          </p>

          {/* Date */}
          <p className="text-xs text-gray-400">
            投稿: {formatDate(paper.published)}
            {paper.updated !== paper.published && ` · 更新: ${formatDate(paper.updated)}`}
          </p>

          {/* arxiv link */}
          <a
            href={paper.absUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-2 text-xs text-indigo-500 underline"
          >
            arxiv: {paper.arxivId}
          </a>
        </div>

        {/* Abstract */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-3">
          <h2 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
            <span>📄</span> アブストラクト（原文）
          </h2>
          <p className={`text-xs text-gray-600 leading-relaxed ${!showFullAbstract ? 'line-clamp-4' : ''}`}>
            {paper.abstract}
          </p>
          <button
            onClick={() => setShowFullAbstract(!showFullAbstract)}
            className="mt-2 text-xs text-indigo-600 font-medium"
          >
            {showFullAbstract ? '▲ 折りたたむ' : '▼ 全文表示'}
          </button>
        </div>

        {/* AI Summary */}
        <Section
          title="AI日本語要約"
          emoji="🇯🇵"
          defaultOpen={false}
        >
          {!summaryLoaded && !summaryLoading && (
            <button
              onClick={loadSummary}
              className="w-full mt-3 py-2.5 bg-indigo-600 text-white text-sm rounded-xl font-medium"
            >
              日本語要約を生成する ✨
            </button>
          )}
          {summaryLoading && <LoadingSpinner />}
          {summary && (
            <div className="mt-3 space-y-3">
              <div className="bg-indigo-50 rounded-xl p-3">
                <p className="text-sm font-bold text-indigo-900">{summary.headline}</p>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{summary.summary}</p>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">ポイント</p>
                <ul className="space-y-1">
                  {summary.keyPoints.map((point, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="text-indigo-500 mt-0.5 flex-shrink-0">✓</span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-green-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-green-700 mb-1">貢献・新規性</p>
                <p className="text-sm text-green-800">{summary.contribution}</p>
              </div>
            </div>
          )}
        </Section>

        {/* Middle school explanation */}
        <Section title="中学生でもわかる解説" emoji="🎓">
          {!explainLoaded && !explainLoading && (
            <button
              onClick={loadExplanation}
              className="w-full mt-3 py-2.5 bg-yellow-500 text-white text-sm rounded-xl font-medium"
            >
              やさしく説明してもらう 📚
            </button>
          )}
          {explainLoading && <LoadingSpinner />}
          {explanation && (
            <div className="mt-3 space-y-4">
              <div className="bg-yellow-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-yellow-700 mb-1">これって何したの？</p>
                <p className="text-sm text-gray-800">{explanation.whatIsThis}</p>
              </div>
              <div className="bg-green-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-green-700 mb-1">なんですごいの？</p>
                <p className="text-sm text-gray-800">{explanation.whyImportant}</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-blue-700 mb-1">身近なもので例えると？</p>
                <p className="text-sm text-gray-800">{explanation.analogy}</p>
              </div>
              {explanation.keywords && explanation.keywords.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 mb-2">難しい言葉の解説</p>
                  <div className="space-y-2">
                    {explanation.keywords.map((kw, i) => (
                      <div key={i} className="border border-gray-100 rounded-xl p-3">
                        <p className="text-xs font-semibold text-gray-700 mb-0.5">📖 {kw.term}</p>
                        <p className="text-xs text-gray-600">{kw.simple}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="bg-pink-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-pink-700 mb-1">✨ 面白いポイント</p>
                <p className="text-sm text-gray-800">{explanation.funFact}</p>
              </div>
            </div>
          )}
        </Section>

        {/* AI Landscape */}
        <Section title="AI全体での位置付け" emoji="🗺️">
          {!positionLoaded && !positionLoading && (
            <button
              onClick={loadPosition}
              className="w-full mt-3 py-2.5 bg-purple-600 text-white text-sm rounded-xl font-medium"
            >
              AI分野での位置付けを分析する 🔭
            </button>
          )}
          {positionLoading && <LoadingSpinner />}
          {position && (
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-medium">
                  {position.field}
                </span>
                {position.subfield && (
                  <span className="text-xs bg-purple-50 text-purple-600 px-2 py-1 rounded-full">
                    {position.subfield}
                  </span>
                )}
              </div>
              <DifficultyBar level={position.difficultyLevel} />
              <p className="text-xs text-gray-500 italic">{position.difficultyReason}</p>
              <div className="bg-purple-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-purple-700 mb-1">AI研究での位置付け</p>
                <p className="text-sm text-gray-800 leading-relaxed">{position.aiLandscape}</p>
              </div>
              {position.relatedTrends && position.relatedTrends.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 mb-1.5">関連するトレンド</p>
                  <div className="flex flex-wrap gap-1.5">
                    {position.relatedTrends.map((trend, i) => (
                      <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        #{trend}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {position.predecessors && position.predecessors.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 mb-1.5">前提となる技術・研究</p>
                  <ul className="space-y-1">
                    {position.predecessors.map((pred, i) => (
                      <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                        <span className="text-gray-400 flex-shrink-0 mt-0.5">→</span>
                        {pred}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="bg-indigo-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-indigo-700 mb-1">将来への影響</p>
                <p className="text-sm text-gray-800">{position.impact}</p>
              </div>
            </div>
          )}
        </Section>

        {/* Related papers */}
        <Section title="関連論文" emoji="🔗">
          {!relatedLoaded && !relatedLoading && (
            <button
              onClick={loadRelated}
              className="w-full mt-3 py-2.5 bg-teal-600 text-white text-sm rounded-xl font-medium"
            >
              関連論文を探す 🔍
            </button>
          )}
          {relatedLoading && <LoadingSpinner />}
          {related.length > 0 && (
            <div className="mt-3 space-y-2">
              {related.map((p) => (
                <Link
                  key={p.arxivId}
                  href={`/papers/${encodeURIComponent(p.arxivId)}`}
                  className="block border border-gray-100 rounded-xl p-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex flex-wrap gap-1 mb-1">
                    {p.categories.slice(0, 2).map((cat) => (
                      <span key={cat} className={`text-xs px-1.5 py-0.5 rounded-full ${CATEGORY_COLORS[cat] || 'bg-gray-100 text-gray-600'}`}>
                        {CATEGORY_LABELS[cat] || cat}
                      </span>
                    ))}
                    <span className="text-xs text-gray-400 ml-auto">{formatDate(p.published)}</span>
                  </div>
                  <p className="text-xs font-medium text-gray-800 leading-snug line-clamp-2">
                    {p.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">
                    {p.authors.slice(0, 2).join(', ')}
                  </p>
                </Link>
              ))}
            </div>
          )}
          {relatedLoaded && related.length === 0 && (
            <p className="text-xs text-gray-500 mt-3 text-center py-3">関連論文が見つかりませんでした</p>
          )}
        </Section>

        {/* Bottom spacing */}
        <div className="h-8" />
      </div>
    </div>
  );
}
