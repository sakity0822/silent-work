'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { tasksApi } from '@/lib/api';
import WorkerLayout from '@/components/WorkerLayout';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  IN_PROGRESS: { label: '作業中', color: 'bg-blue-100 text-blue-700' },
  SUBMITTED: { label: '確認待ち', color: 'bg-yellow-100 text-yellow-700' },
  COMPLETED: { label: '完了', color: 'bg-green-100 text-green-700' },
};

export default function MyTasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    tasksApi
      .list({ status: 'mine' })
      .then((res) => setTasks(res.data.tasks))
      .finally(() => setLoading(false));
  }, []);

  return (
    <WorkerLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">進行中のお仕事</h1>
          <p className="text-sm text-gray-500 mt-0.5">受注済み・納品済みのタスク一覧</p>
        </div>

        {loading && (
          <div className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        )}

        {!loading && tasks.length === 0 && (
          <div className="card text-center py-12">
            <p className="text-4xl mb-3">💼</p>
            <p className="text-gray-500">受注中のお仕事はありません</p>
            <button
              onClick={() => router.push('/worker/tasks')}
              className="text-primary-600 text-sm font-medium mt-2 underline"
            >
              お仕事一覧を見る →
            </button>
          </div>
        )}

        {tasks.map((task) => {
          const status = STATUS_LABELS[task.status] || { label: task.status, color: 'bg-gray-100 text-gray-600' };

          return (
            <button
              key={task.id}
              onClick={() =>
                task.status === 'IN_PROGRESS' || task.status === 'SUBMITTED'
                  ? router.push(`/worker/chat/${task.id}`)
                  : router.push(`/worker/tasks/${task.id}`)
              }
              className="card w-full text-left hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-2">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${status.color}`}>
                  {status.label}
                </span>
                <span className="text-primary-600 font-bold">¥{task.reward.toLocaleString()}</span>
              </div>
              <h2 className="font-semibold text-gray-900 mb-1">{task.title}</h2>
              <p className="text-xs text-gray-400">
                締切:{' '}
                {format(new Date(task.deadline), 'M月d日（E）', { locale: ja })}
              </p>
            </button>
          );
        })}
      </div>
    </WorkerLayout>
  );
}
