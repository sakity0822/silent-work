'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { tasksApi } from '@/lib/api';
import ClientLayout from '@/components/ClientLayout';

const STATUS_LABELS: Record<string, { label: string; color: string; icon: string }> = {
  OPEN: { label: '募集中', color: 'bg-green-100 text-green-700', icon: '🟢' },
  IN_PROGRESS: { label: '作業中', color: 'bg-blue-100 text-blue-700', icon: '⚡' },
  SUBMITTED: { label: '確認待ち', color: 'bg-orange-100 text-orange-700', icon: '📦' },
  COMPLETED: { label: '完了', color: 'bg-gray-100 text-gray-600', icon: '✅' },
  CANCELLED: { label: 'キャンセル', color: 'bg-red-100 text-red-600', icon: '❌' },
};

export default function ClientDashboardPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    tasksApi
      .list()
      .then((res) => setTasks(res.data.tasks))
      .finally(() => setLoading(false));
  }, []);

  const stats = {
    open: tasks.filter((t) => t.status === 'OPEN').length,
    inProgress: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    submitted: tasks.filter((t) => t.status === 'SUBMITTED').length,
    completed: tasks.filter((t) => t.status === 'COMPLETED').length,
  };

  return (
    <ClientLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">ダッシュボード</h1>
          <button
            onClick={() => router.push('/client/tasks/new')}
            className="btn-primary py-2 px-4 text-sm"
          >
            + タスク作成
          </button>
        </div>

        {/* 統計 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: '募集中', value: stats.open, color: 'text-green-600' },
            { label: '作業中', value: stats.inProgress, color: 'text-blue-600' },
            { label: '確認待ち', value: stats.submitted, color: 'text-orange-600', badge: stats.submitted > 0 },
            { label: '完了', value: stats.completed, color: 'text-gray-600' },
          ].map((stat) => (
            <div key={stat.label} className="card text-center relative">
              {stat.badge && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                  {stat.value}
                </span>
              )}
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* 要確認の警告 */}
        {stats.submitted > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-center gap-3">
            <span className="text-2xl">📦</span>
            <div>
              <p className="font-semibold text-orange-800 text-sm">
                確認待ちの納品物があります（{stats.submitted}件）
              </p>
              <p className="text-orange-600 text-xs mt-0.5">
                ワーカーが作業を完了しました。納品物を確認して完了処理をしてください。
              </p>
            </div>
          </div>
        )}

        {/* タスク一覧 */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-3">タスク一覧</h2>

          {loading && (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="card animate-pulse">
                  <div className="h-5 bg-gray-200 rounded w-3/4 mb-3" />
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                </div>
              ))}
            </div>
          )}

          {!loading && tasks.length === 0 && (
            <div className="card text-center py-12">
              <p className="text-4xl mb-3">📝</p>
              <p className="text-gray-500">まだタスクがありません</p>
              <button
                onClick={() => router.push('/client/tasks/new')}
                className="btn-primary mt-4 py-2 px-6 text-sm"
              >
                最初のタスクを作成する →
              </button>
            </div>
          )}

          <div className="space-y-3">
            {tasks.map((task) => {
              const status = STATUS_LABELS[task.status] || { label: task.status, color: 'bg-gray-100 text-gray-600', icon: '•' };
              return (
                <button
                  key={task.id}
                  onClick={() => router.push(`/client/tasks/${task.id}`)}
                  className="card w-full text-left hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${status.color}`}>
                          {status.icon} {status.label}
                        </span>
                        {task.status === 'SUBMITTED' && (
                          <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium animate-pulse">
                            要確認
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-gray-900">{task.title}</h3>
                      <p className="text-xs text-gray-400 mt-1">
                        締切: {format(new Date(task.deadline), 'M月d日', { locale: ja })} ·
                        報酬: ¥{task.reward.toLocaleString()}
                      </p>
                    </div>
                    <svg className="w-5 h-5 text-gray-300 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ClientLayout>
  );
}
