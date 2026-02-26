'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';

const navItems = [
  { href: '/worker/tasks', label: 'お仕事一覧', icon: '📋' },
  { href: '/worker/my-tasks', label: '進行中', icon: '⚡' },
  { href: '/worker/earnings', label: '報酬', icon: '💰' },
];

export default function WorkerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, hydrate, logout } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (user && user.role !== 'WORKER') {
      router.push('/client/dashboard');
    } else if (!user && typeof window !== 'undefined' && !localStorage.getItem('token')) {
      router.push('/login');
    }
  }, [user, router]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* トップバー */}
      <header className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-primary-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">SW</span>
          </div>
          <span className="font-bold text-gray-900">Silent Work</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{user?.name}</span>
          <button
            onClick={() => {
              logout();
              router.push('/login');
            }}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            ログアウト
          </button>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">{children}</main>

      {/* ボトムナビ（モバイル） */}
      <nav className="bg-white border-t border-gray-100 px-4 py-2 flex justify-around sticky bottom-0">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl transition-colors ${
                active ? 'text-primary-600' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
