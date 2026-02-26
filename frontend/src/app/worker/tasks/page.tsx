'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { tasksApi } from '@/lib/api';
import WorkerLayout from '@/components/WorkerLayout';

interface Task {
  id: string;
  title: string;
  description: string;
  reward: number;
  deadline: string;
  status: string;
  client: { id: string; name: string };
  _count: { messages: number };
}

export default function WorkerTasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    tasksApi
      .list({ status: 'OPEN' })
      .then((res) => setTasks(res.data.tasks))
      .catch(() => setError('タスクの読み込みに失敗しました'))
      .finally(() => setLoading(false));
  }, []);

  const daysUntil = (deadline: string) => {
    const diff = Math.ceil(
      (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    return diff;
  };

  return (
    <WorkerLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">お仕事一覧</h1>
          <p className="text-sm text-gray-500 mt-0.5">気になる仕事をタップして詳細を確認</p>
        </div>

        {loading && (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
                <div className="h-3 bg-gray-200 rounded w-full mb-2" />
                <div className="h-3 bg-gray-200 rounded w-2/3" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="card text-center py-12">
            <p className="text-red-500">{error}</p>
          </div>
        )}

        {!loading && !error && tasks.length === 0 && (
          <div className="card text-center py-12">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-gray-500">現在募集中の仕事はありません</p>
            <p className="text-sm text-gray-400 mt-1">しばらくしてからまた確認してください</p>
          </div>
        )}

        {tasks.map((task) => {
          const days = daysUntil(task.deadline);
          const isUrgent = days <= 2;

          return (
            <button
              key={task.id}
              onClick={() => router.push(`/worker/tasks/${task.id}`)}
              className="card w-full text-left hover:shadow-md transition-shadow duration-200 hover:border-primary-100"
            >
              <div className="flex items-start justify-between mb-3">
                <h2 className="font-semibold text-gray-900 leading-snug flex-1 pr-4">
                  {task.title}
                </h2>
                <span className="text-primary-600 font-bold text-lg whitespace-nowrap">
                  ¥{task.reward.toLocaleString()}
                </span>
              </div>

              <p className="text-sm text-gray-500 line-clamp-2 mb-4">{task.description}</p>

              <div className="flex items-center gap-3 text-xs">
                <span
                  className={`px-2.5 py-1 rounded-full font-medium ${
                    isUrgent
                      ? 'bg-red-100 text-red-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {isUrgent ? '⚠️ ' : '📅 '}
                  締切: {days > 0 ? `あと${days}日` : '本日まで'}
                </span>
                <span className="text-gray-400">
                  {format(new Date(task.deadline), 'M月d日', { locale: ja })}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </WorkerLayout>
  );
}
