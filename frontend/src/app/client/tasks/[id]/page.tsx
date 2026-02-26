'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { tasksApi, messagesApi, submissionsApi } from '@/lib/api';
import ClientLayout from '@/components/ClientLayout';

export default function ClientTaskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [task, setTask] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyInput, setReplyInput] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState('');

  const taskId = params.id as string;

  useEffect(() => {
    Promise.all([
      tasksApi.get(taskId).then((res) => setTask(res.data.task)),
      messagesApi.list(taskId).then((res) => setMessages(res.data.messages)),
      submissionsApi.list(taskId).then((res) => setSubmissions(res.data.submissions)),
    ]).finally(() => setLoading(false));
  }, [taskId]);

  const handleReply = async () => {
    if (!replyInput.trim()) return;
    setSendingReply(true);
    try {
      const res = await messagesApi.clientReply(taskId, replyInput.trim());
      setMessages((prev) => [...prev, res.data.message]);
      setReplyInput('');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '送信に失敗しました');
    } finally {
      setSendingReply(false);
    }
  };

  const handleComplete = async () => {
    if (!confirm('このタスクを完了にして、報酬をワーカーに支払いますか？')) return;
    setCompleting(true);
    try {
      await tasksApi.complete(taskId);
      const res = await tasksApi.get(taskId);
      setTask(res.data.task);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '完了処理に失敗しました');
    } finally {
      setCompleting(false);
    }
  };

  return (
    <ClientLayout>
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-3/4 mb-3" />
              <div className="h-3 bg-gray-200 rounded w-full" />
            </div>
          ))}
        </div>
      ) : task ? (
        <div className="space-y-5">
          {/* タスク情報 */}
          <div className="card">
            <div className="flex items-start justify-between mb-3">
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                  task.status === 'OPEN'
                    ? 'bg-green-100 text-green-700'
                    : task.status === 'IN_PROGRESS'
                    ? 'bg-blue-100 text-blue-700'
                    : task.status === 'SUBMITTED'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {task.status === 'OPEN' ? '🟢 募集中'
                  : task.status === 'IN_PROGRESS' ? '⚡ 作業中'
                  : task.status === 'SUBMITTED' ? '📦 確認待ち'
                  : task.status === 'COMPLETED' ? '✅ 完了'
                  : task.status}
              </span>
              <span className="text-primary-600 font-bold">¥{task.reward.toLocaleString()}</span>
            </div>

            <h1 className="text-xl font-bold text-gray-900 mb-3">{task.title}</h1>

            <div className="grid grid-cols-2 gap-3 text-sm mb-3">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 text-xs mb-0.5">締め切り</p>
                <p className="font-semibold">
                  {format(new Date(task.deadline), 'M月d日（E）', { locale: ja })}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 text-xs mb-0.5">担当ワーカー</p>
                <p className="font-semibold">{task.worker?.name || '未アサイン'}</p>
              </div>
            </div>
          </div>

          {/* 納品物 */}
          {submissions.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-gray-900 mb-3">📦 納品物</h2>
              <div className="space-y-3">
                {submissions.map((sub) => (
                  <div key={sub.id} className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-medium text-sm text-gray-900">{sub.fileName}</p>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          sub.status === 'approved'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {sub.status === 'approved' ? '承認済み' : '確認中'}
                      </span>
                    </div>
                    {sub.comment && <p className="text-xs text-gray-500">{sub.comment}</p>}
                    {sub.fileUrl && !sub.fileUrl.startsWith('memory://') && (
                      <a
                        href={sub.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 text-xs underline mt-1 inline-block"
                      >
                        ファイルを開く →
                      </a>
                    )}
                  </div>
                ))}
              </div>

              {task.status === 'SUBMITTED' && (
                <button
                  onClick={handleComplete}
                  disabled={completing}
                  className="btn-primary w-full mt-4"
                >
                  {completing ? '処理中...' : '✅ 確認完了 - 報酬を支払う'}
                </button>
              )}
            </div>
          )}

          {/* エラー */}
          {error && (
            <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3">{error}</div>
          )}

          {/* チャットログ */}
          {(task.status !== 'OPEN') && (
            <div className="card">
              <h2 className="font-semibold text-gray-900 mb-4">💬 チャットログ</h2>
              <div className="space-y-3 max-h-80 overflow-y-auto no-scrollbar">
                {messages.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-4">
                    まだメッセージはありません
                  </p>
                )}
                {messages.map((msg) => (
                  <div key={msg.id} className="flex items-start gap-3">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs ${
                        msg.senderRole === 'WORKER'
                          ? 'bg-gray-200'
                          : 'bg-primary-100'
                      }`}
                    >
                      {msg.senderRole === 'WORKER' ? '👤' : '🤖'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-medium text-gray-600">
                          {msg.senderRole === 'WORKER' ? 'ワーカー' : msg.isAiMessage ? 'AI' : 'あなた'}
                        </span>
                        <span className="text-xs text-gray-400">
                          {format(new Date(msg.createdAt), 'M/d HH:mm')}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* クライアント返信フォーム */}
              {(task.status === 'IN_PROGRESS' || task.status === 'SUBMITTED') && (
                <div className="mt-4 border-t border-gray-100 pt-4">
                  <p className="text-xs text-gray-500 mb-2">
                    ワーカーへの返答（AIが翻訳してわかりやすく伝えます）
                  </p>
                  <div className="flex gap-2">
                    <textarea
                      value={replyInput}
                      onChange={(e) => setReplyInput(e.target.value)}
                      placeholder="ワーカーへの返答を入力..."
                      rows={2}
                      className="input-field flex-1 resize-none text-sm"
                    />
                    <button
                      onClick={handleReply}
                      disabled={!replyInput.trim() || sendingReply}
                      className="btn-primary px-4 self-end"
                    >
                      {sendingReply ? '...' : '送信'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button onClick={() => router.push('/client/dashboard')} className="btn-secondary w-full">
            ← ダッシュボードに戻る
          </button>
        </div>
      ) : (
        <p className="text-red-500">タスクが見つかりません</p>
      )}
    </ClientLayout>
  );
}
