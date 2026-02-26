'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { messagesApi, submissionsApi, tasksApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import WorkerLayout from '@/components/WorkerLayout';

interface Message {
  id: string;
  content: string;
  isAiMessage: boolean;
  senderRole: string;
  senderId: string;
  createdAt: string;
  sender: { id: string; name: string; role: string };
}

export default function WorkerChatPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const taskId = params.taskId as string;

  const [task, setTask] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadComment, setUploadComment] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      tasksApi.get(taskId).then((res) => setTask(res.data.task)),
      messagesApi.list(taskId).then((res) => setMessages(res.data.messages)),
    ]).finally(() => setLoading(false));
  }, [taskId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    const content = input.trim();
    setInput('');
    setSending(true);

    // 楽観的 UI 更新
    const tempMsg: Message = {
      id: `temp-${Date.now()}`,
      content,
      isAiMessage: false,
      senderRole: 'WORKER',
      senderId: user?.id || '',
      createdAt: new Date().toISOString(),
      sender: { id: user?.id || '', name: user?.name || '', role: 'WORKER' },
    };
    setMessages((prev) => [...prev, tempMsg]);

    try {
      const res = await messagesApi.send(taskId, content);
      setMessages((prev) =>
        prev
          .filter((m) => m.id !== tempMsg.id)
          .concat([res.data.message, ...(res.data.aiMessage ? [res.data.aiMessage] : [])])
      );
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
      setInput(content);
    } finally {
      setSending(false);
    }
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);
    try {
      await submissionsApi.upload(taskId, uploadFile, uploadComment);
      setShowUpload(false);
      setUploadFile(null);
      setUploadComment('');
      // メッセージ更新
      const res = await messagesApi.list(taskId);
      setMessages(res.data.messages);
      const taskRes = await tasksApi.get(taskId);
      setTask(taskRes.data.task);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'アップロードに失敗しました');
    } finally {
      setUploading(false);
    }
  };

  const isWorkerMessage = (msg: Message) => msg.senderId === user?.id;

  return (
    <WorkerLayout>
      <div className="flex flex-col h-[calc(100vh-8rem)]">
        {/* タスク情報バー */}
        {task && (
          <div className="bg-white border border-gray-100 rounded-2xl p-4 mb-4 flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 text-sm truncate">{task.title}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                報酬: ¥{task.reward?.toLocaleString()} ·{' '}
                {task.status === 'SUBMITTED' ? '✅ 納品済み' : task.status === 'COMPLETED' ? '🎉 完了' : '⚡ 作業中'}
              </p>
            </div>
            {task.status === 'IN_PROGRESS' && (
              <button
                onClick={() => setShowUpload(true)}
                className="ml-3 bg-primary-600 text-white text-sm font-medium px-3 py-2 rounded-xl hover:bg-primary-700 transition-colors whitespace-nowrap"
              >
                📎 納品
              </button>
            )}
          </div>
        )}

        {/* メッセージ一覧 */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pb-4">
          {loading && (
            <div className="text-center py-8 text-gray-400 text-sm">読み込み中...</div>
          )}

          {messages.map((msg) => {
            const isMe = isWorkerMessage(msg);
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[85%]">
                  {!isMe && (
                    <div className="flex items-center gap-1.5 mb-1">
                      <div className="w-5 h-5 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-xs">🤖</span>
                      </div>
                      <span className="text-xs text-gray-400">AIアシスタント</span>
                    </div>
                  )}
                  <div className={isMe ? 'chat-bubble-worker' : 'chat-bubble-ai'}>
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  </div>
                  <p className={`text-xs text-gray-400 mt-1 ${isMe ? 'text-right' : 'text-left'}`}>
                    {format(new Date(msg.createdAt), 'HH:mm')}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* 入力エリア */}
        {task?.status === 'IN_PROGRESS' && (
          <div className="bg-white border border-gray-100 rounded-2xl p-3 flex gap-2 items-end">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="AIに質問する... (Enterで送信)"
              rows={2}
              className="flex-1 resize-none border-0 outline-none text-sm text-gray-900 placeholder-gray-400 bg-transparent"
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              className="bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white p-2.5 rounded-xl transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        )}

        {task?.status === 'SUBMITTED' && (
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-center">
            <p className="text-blue-700 text-sm font-medium">📦 納品物を提出済みです</p>
            <p className="text-blue-500 text-xs mt-1">クライアントの確認をお待ちください</p>
          </div>
        )}

        {task?.status === 'COMPLETED' && (
          <div className="bg-green-50 border border-green-100 rounded-2xl p-4 text-center">
            <p className="text-green-700 text-sm font-medium">🎉 タスク完了！お疲れ様でした</p>
            <button
              onClick={() => router.push('/worker/earnings')}
              className="text-green-600 text-xs underline mt-1 block"
            >
              報酬を確認する →
            </button>
          </div>
        )}
      </div>

      {/* 納品アップロードモーダル */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h3 className="font-bold text-lg mb-4">📎 納品物をアップロード</h3>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-primary-300 transition-colors mb-4"
            >
              {uploadFile ? (
                <p className="text-sm font-medium text-gray-700">{uploadFile.name}</p>
              ) : (
                <>
                  <p className="text-3xl mb-2">📁</p>
                  <p className="text-sm text-gray-500">タップしてファイルを選択</p>
                  <p className="text-xs text-gray-400 mt-1">PDF, Word, Excel, 画像, ZIP など (最大20MB)</p>
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            />

            <textarea
              value={uploadComment}
              onChange={(e) => setUploadComment(e.target.value)}
              placeholder="コメント（任意）: 作業メモや確認事項があれば"
              rows={3}
              className="input-field mb-4 text-sm resize-none"
            />

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowUpload(false);
                  setUploadFile(null);
                }}
                className="btn-secondary flex-1"
              >
                キャンセル
              </button>
              <button
                onClick={handleUpload}
                disabled={!uploadFile || uploading}
                className="btn-primary flex-1"
              >
                {uploading ? 'アップロード中...' : '納品する'}
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkerLayout>
  );
}
