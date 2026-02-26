'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';

export default function HomePage() {
  const router = useRouter();
  const { user, hydrate } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (user) {
      if (user.role === 'WORKER') router.push('/worker/tasks');
      else if (user.role === 'CLIENT') router.push('/client/dashboard');
    }
  }, [user, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50/20">
      {/* ヘッダー */}
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">SW</span>
          </div>
          <span className="font-bold text-xl text-gray-900">Silent Work</span>
        </div>
        <div className="flex gap-3">
          <Link href="/login" className="btn-secondary py-2 px-5 text-sm">
            ログイン
          </Link>
          <Link href="/register" className="btn-primary py-2 px-5 text-sm">
            無料で始める
          </Link>
        </div>
      </header>

      {/* ヒーロー */}
      <main className="max-w-4xl mx-auto px-6 pt-20 pb-32 text-center">
        <div className="inline-flex items-center gap-2 bg-primary-100 text-primary-700 text-sm font-medium px-4 py-1.5 rounded-full mb-8">
          <span>🤫</span>
          <span>人と話さずに、お仕事できます</span>
        </div>

        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight mb-6">
          AI と一緒に、
          <br />
          <span className="text-primary-600">静かに</span>
          働こう。
        </h1>

        <p className="text-lg text-gray-500 mb-12 max-w-2xl mx-auto leading-relaxed">
          タスク受注から質問・納品・報酬受取まで、すべてAIが仲介。
          <br />
          誰とも直接話さず、自分のペースで仕事ができます。
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-20">
          <Link href="/register?role=WORKER" className="btn-primary text-base py-4 px-8">
            ワーカーとして始める →
          </Link>
          <Link href="/register?role=CLIENT" className="btn-secondary text-base py-4 px-8">
            仕事を依頼したい
          </Link>
        </div>

        {/* 特徴 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          {[
            {
              icon: '🤖',
              title: 'AIが全部通訳',
              desc: 'クライアントへの質問も、回答の受け取りも、すべてAIがやさしく翻訳してくれます。',
            },
            {
              icon: '🔒',
              title: '匿名・安心',
              desc: 'NDA締結済みのプラットフォーム。個人情報は守られます。',
            },
            {
              icon: '💰',
              title: '確実に報酬受取',
              desc: 'エスクロー決済で、作業完了後に確実に報酬が支払われます。',
            },
          ].map((item) => (
            <div key={item.title} className="card">
              <div className="text-3xl mb-3">{item.icon}</div>
              <h3 className="font-bold text-gray-900 mb-2">{item.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* フッター */}
      <footer className="border-t border-gray-100 py-8 text-center text-sm text-gray-400">
        <p>© 2024 Silent Work. すべての人が、自分らしく働けるように。</p>
      </footer>
    </div>
  );
}
