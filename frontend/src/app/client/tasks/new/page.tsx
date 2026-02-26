'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { tasksApi } from '@/lib/api';
import ClientLayout from '@/components/ClientLayout';

interface TaskForm {
  title: string;
  description: string;
  reward: number;
  deadline: string;
}

export default function NewTaskPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<TaskForm>();

  const reward = watch('reward');

  const onSubmit = async (data: TaskForm) => {
    setLoading(true);
    setError('');
    try {
      const res = await tasksApi.create(data);
      router.push(`/client/tasks/${res.data.task.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'タスクの作成に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  // 明日以降の日付を設定
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <ClientLayout>
      <div className="max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">タスク作成</h1>
          <p className="text-sm text-gray-500 mt-1">
            ワーカーに依頼する仕事の詳細を入力してください
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl p-3 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="card space-y-5">
            <div>
              <label className="label">タスクのタイトル *</label>
              <input
                type="text"
                className="input-field"
                placeholder="例: 商品説明文の作成（10件）"
                {...register('title', { required: 'タイトルを入力してください' })}
              />
              {errors.title && (
                <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>
              )}
            </div>

            <div>
              <label className="label">作業内容の詳細 *</label>
              <p className="text-xs text-gray-400 mb-2">
                ワーカーが迷わないよう、できるだけ具体的に書いてください
              </p>
              <textarea
                rows={8}
                className="input-field resize-none"
                placeholder={`例:
ECサイトに掲載する商品説明文を10件作成してください。

【条件】
- 各商品200文字以上
- キーワードを自然に含める
- 丁寧で読みやすい文体

【提供資料】
商品名・特徴・キーワードはチャットでお伝えします。`}
                {...register('description', { required: '詳細を入力してください' })}
              />
              {errors.description && (
                <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">報酬（円）*</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="5000"
                  min={100}
                  {...register('reward', {
                    required: '報酬を入力してください',
                    min: { value: 100, message: '100円以上を設定してください' },
                    valueAsNumber: true,
                  })}
                />
                {errors.reward && (
                  <p className="text-red-500 text-xs mt-1">{errors.reward.message}</p>
                )}
                {reward && reward > 0 && (
                  <p className="text-xs text-gray-400 mt-1">
                    ワーカー受取: ¥{Math.floor(reward * 0.9).toLocaleString()}
                    <span className="ml-1">（手数料10%差引）</span>
                  </p>
                )}
              </div>

              <div>
                <label className="label">締め切り日 *</label>
                <input
                  type="date"
                  className="input-field"
                  min={minDate}
                  {...register('deadline', { required: '締め切りを設定してください' })}
                />
                {errors.deadline && (
                  <p className="text-red-500 text-xs mt-1">{errors.deadline.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* 注意事項 */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
            <p className="font-medium mb-1">💡 タスク作成のポイント</p>
            <ul className="space-y-1 text-xs text-blue-600">
              <li>• 作業手順を順番に書くと、ワーカーが迷いません</li>
              <li>• 納品物のファイル形式（PDF・Excel等）を明記してください</li>
              <li>• 質問があってもAIが対応するので安心です</li>
              <li>• 報酬は作業完了・確認後にワーカーに支払われます</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="btn-secondary flex-1"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1"
            >
              {loading ? '作成中...' : 'タスクを公開する →'}
            </button>
          </div>
        </form>
      </div>
    </ClientLayout>
  );
}
