'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

interface Paper {
  id: string;
  arxivId: string;
  title: string;
  authors: string[];
  abstract: string;
  published: string;
  categories: string[];
  pdfUrl: string;
}

const CATEGORY_OPTIONS = [
  { value: 'cs.AI', label: 'AI全般', color: 'bg-purple-100 text-purple-700' },
  { value: 'cs.LG', label: '機械学習', color: 'bg-blue-100 text-blue-700' },
  { value: 'cs.CL', label: '自然言語処理', color: 'bg-green-100 text-green-700' },
  { value: 'cs.CV', label: '画像認識', color: 'bg-orange-100 text-orange-700' },
  { value: 'cs.RO', label: 'ロボット', color: 'bg-red-100 text-red-700' },
];

const CATEGORY_COLORS: Record<string, string> = {
  'cs.AI': 'bg-purple-100 text-purple-700',
  'cs.LG': 'bg-blue-100 text-blue-700',
  'cs.CL': 'bg-green-100 text-green-700',
  'cs.CV': 'bg-orange-100 text-orange-700',
  'cs.RO': 'bg-red-100 text-red-700',
  'cs.NE': 'bg-yellow-100 text-yellow-700',
  'stat.ML': 'bg-cyan-100 text-cyan-700',
};

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('ja-JP', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}

function PaperCard({ paper }: { paper: Paper }) {
  const [expanded, setExpanded] = useState(false);
  const mainCategory = paper.categories[0] || 'cs.AI';
  const colorClass = CATEGORY_COLORS[mainCategory] || 'bg-gray-100 text-gray-700';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-3 active:scale-[0.99] transition-transform">
      {/* Category badges */}
      <div className="flex flex-wrap gap-1 mb-2">
        {paper.categories.slice(0, 3).map((cat) => (
          <span
            key={cat}
            className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[cat] || 'bg-gray-100 text-gray-600'}`}
          >
            {CATEGORY_OPTIONS.find((o) => o.value === cat)?.label || cat}
          </span>
        ))}
        <span className="text-xs text-gray-400 ml-auto">{formatDate(paper.published)}</span>
      </div>

      {/* Title */}
      <Link href={`/papers/${encodeURIComponent(paper.arxivId)}`}>
        <h2 className="text-sm font-semibold text-gray-900 leading-snug mb-1 hover:text-indigo-600 transition-colors">
          {paper.title}
        </h2>
      </Link>

      {/* Authors */}
      <p className="text-xs text-gray-500 mb-2 truncate">
        {paper.authors.slice(0, 3).join(', ')}
        {paper.authors.length > 3 && ` 他${paper.authors.length - 3}名`}
      </p>

      {/* Abstract toggle */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="text-xs text-indigo-600 font-medium flex items-center gap-1"
      >
        {expanded ? '閉じる ▲' : 'アブストラクトを見る ▼'}
      </button>

      {expanded && (
        <p className="mt-2 text-xs text-gray-600 leading-relaxed border-t border-gray-50 pt-2">
          {paper.abstract}
        </p>
      )}

      {/* Action buttons */}
      <div className="flex gap-2 mt-3 pt-3 border-t border-gray-50">
        <Link
          href={`/papers/${encodeURIComponent(paper.arxivId)}`}
          className="flex-1 text-center text-xs bg-indigo-600 text-white py-2 rounded-xl font-medium"
        >
          詳しく読む ✨
        </Link>
        <a
          href={paper.pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs border border-gray-200 text-gray-600 py-2 px-3 rounded-xl font-medium"
        >
          PDF
        </a>
      </div>
    </div>
  );
}

export default function PapersPage() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['cs.AI', 'cs.LG', 'cs.CL', 'cs.CV']);
  const [searchQuery, setSearchQuery] = useState('');
  const [inputQuery, setInputQuery] = useState('');

  const fetchPapers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('categories', selectedCategories.join(','));
      params.set('max', '20');
      if (searchQuery) params.set('q', searchQuery);
      const res = await fetch(`/api/papers?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setPapers(data.papers || []);
    } catch {
      setError('論文の取得に失敗しました。もう一度お試しください。');
    } finally {
      setLoading(false);
    }
  }, [selectedCategories, searchQuery]);

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(inputQuery.trim());
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <span className="text-2xl">🧠</span>
            AI論文リーダー
          </h1>
          <p className="text-xs text-gray-500">arxivの最新AI論文を毎日チェック</p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">
        {/* Search */}
        <form onSubmit={handleSearch} className="mb-4 flex gap-2">
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="キーワードで検索..."
            className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
          <button
            type="submit"
            className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium"
          >
            検索
          </button>
        </form>

        {/* Category filters */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
          {CATEGORY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => toggleCategory(opt.value)}
              className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full font-medium border transition-all ${
                selectedCategories.includes(opt.value)
                  ? `${opt.color} border-current`
                  : 'bg-white text-gray-500 border-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Results count */}
        {!loading && !error && (
          <p className="text-xs text-gray-500 mb-3">
            {papers.length}件の論文
            {searchQuery && ` — 「${searchQuery}」の結果`}
          </p>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 animate-pulse">
                <div className="flex gap-2 mb-2">
                  <div className="h-5 w-16 bg-gray-100 rounded-full" />
                  <div className="h-5 w-12 bg-gray-100 rounded-full" />
                </div>
                <div className="h-4 bg-gray-100 rounded mb-1" />
                <div className="h-4 bg-gray-100 rounded w-4/5 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700 text-center">
            <p>{error}</p>
            <button onClick={fetchPapers} className="mt-2 text-red-600 font-medium underline">
              再試行
            </button>
          </div>
        )}

        {/* Papers */}
        {!loading && !error && papers.map((paper) => (
          <PaperCard key={paper.arxivId} paper={paper} />
        ))}

        {!loading && !error && papers.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-sm">論文が見つかりませんでした</p>
          </div>
        )}
      </div>
    </div>
  );
}
