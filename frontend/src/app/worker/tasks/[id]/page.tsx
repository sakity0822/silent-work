'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { tasksApi } from '@/lib/api';
import WorkerLayout from '@/components/WorkerLayout';
import { useAuthStore } from '@/lib/store';

interface Task {
  id: string;
  title: string;
  description: string;
  reward: number;
  deadline: string;
  status: string;
  workerId: string | null;
  client: { id: string; name: string };
}

export default function TaskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    tasksApi
      .get(params.id as string)
      .then((res) => setTask(res.data.task))
      .catch(() => setError('タスクの読み込みに失敗しました'))
      .finally(() => setLoading(false));
  }, [params.id]);

  const handleAccept = async () => {
    if (!task) return;
    setAccepting(true);
    try {
      await tasksApi.accept(task.id);
      router.push(`/worker/chat/${task.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '受注に失敗しました');
      setAccepting(false);
    }
  };

  const isMyTask = task?.workerId === user?.id;

  return (
    <WorkerLayout>
      {loading && (
        <div className="card animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-3/4 mb-4" />
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-3 bg-gray-200 rounded" />
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="card text-center py-12">
          <p className="text-red-500">{error}</p>
        </div>
      )}

      {task && (
        <div className="space-y-4">
          {/* タスク情報 */}
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                  task.status === 'OPEN'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {task.status === 'OPEN' ? '募集中' : task.status === 'IN_PROGRESS' ? '作業中' : task.status}
              </span>
              <span className="text-2xl font-bold text-primary-600">
                ¥{task.reward.toLocaleString()}
              </span>
            </div>

            <h1 className="text-xl font-bold text-gray-900 mb-4">{task.title}</h1>

            <div className="bg-gray-50 rounded-xl p-4 mb-4">
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {task.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 text-xs mb-0.5">締め切り</p>
                <p className="font-semibold">
                  {format(new Date(task.deadline), 'M月d日（E）', { locale: ja })}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 text-xs mb-0.5">報酬</p>
                <p className="font-semibold text-primary-600">¥{task.reward.toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* AI サポートの説明 */}
          <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl">🤖</span>
              <div>
                <p className="font-semibold text-primary-800 text-sm mb-1">
                  AIがサポートします！
                </p>
                <p className="text-primary-700 text-xs leading-relaxed">
                  受注後のチャット画面で、わからないことをAIに何でも質問できます。
                  クライアントへの連絡もAIが代わりにやってくれます。
                  人と直接話す必要はありません。
                </p>
              </div>
            </div>
          </div>

          {/* アクションボタン */}
          {task.status === 'OPEN' && !isMyTask && (
            <button
              onClick={handleAccept}
              disabled={accepting}
              className="btn-primary w-full text-lg py-4"
            >
              {accepting ? '受注処理中...' : 'この仕事を受注する →'}
            </button>
          )}

          {isMyTask && (
            <button
              onClick={() => router.push(`/worker/chat/${task.id}`)}
              className="btn-primary w-full text-lg py-4"
            >
              作業チャットを開く →
            </button>
          )}

          <button
            onClick={() => router.back()}
            className="btn-secondary w-full"
          >
            一覧に戻る
          </button>
        </div>
      )}
    </WorkerLayout>
  );
}
