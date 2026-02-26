'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { earningsApi } from '@/lib/api';
import WorkerLayout from '@/components/WorkerLayout';

interface Earning {
  id: string;
  amount: number;
  status: 'PENDING' | 'AVAILABLE' | 'PAID_OUT';
  createdAt: string;
  task: { id: string; title: string };
}

const STATUS_MAP = {
  PENDING: { label: '処理中', color: 'text-yellow-500' },
  AVAILABLE: { label: '出金可能', color: 'text-green-600' },
  PAID_OUT: { label: '出金済み', color: 'text-gray-400' },
};

export default function EarningsPage() {
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [balance, setBalance] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [loading, setLoading] = useState(true);
  const [payingOut, setPayingOut] = useState(false);
  const [message, setMessage] = useState('');

  const fetchEarnings = () => {
    earningsApi
      .list()
      .then((res) => {
        setEarnings(res.data.earnings);
        setBalance(res.data.balance);
        setTotalEarned(res.data.totalEarned);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchEarnings();
  }, []);

  const handlePayout = async () => {
    setPayingOut(true);
    setMessage('');
    try {
      const res = await earningsApi.requestPayout();
      setMessage(res.data.message);
      fetchEarnings();
    } catch (err: any) {
      setMessage(err.response?.data?.error?.message || '出金申請に失敗しました');
    } finally {
      setPayingOut(false);
    }
  };

  return (
    <WorkerLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">報酬・残高</h1>
          <p className="text-sm text-gray-500 mt-0.5">獲得した報酬を確認・出金できます</p>
        </div>

        {/* 残高カード */}
        <div className="bg-gradient-to-br from-primary-600 to-accent-600 rounded-2xl p-6 text-white">
          <p className="text-primary-100 text-sm mb-1">出金可能残高</p>
          <p className="text-4xl font-bold mb-4">¥{balance.toLocaleString()}</p>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-xs">累計獲得</p>
              <p className="text-white font-semibold">¥{totalEarned.toLocaleString()}</p>
            </div>
            <button
              onClick={handlePayout}
              disabled={payingOut || balance < 1000}
              className="bg-white text-primary-700 font-bold px-5 py-2.5 rounded-xl hover:bg-primary-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {payingOut ? '申請中...' : '出金申請'}
            </button>
          </div>
        </div>

        {balance < 1000 && balance > 0 && (
          <p className="text-xs text-gray-500 text-center">
            ※ 出金には最低1,000円必要です（あと¥{(1000 - balance).toLocaleString()}）
          </p>
        )}

        {message && (
          <div className="bg-green-50 border border-green-100 text-green-700 text-sm rounded-xl p-3">
            {message}
          </div>
        )}

        {/* 明細 */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-3">報酬履歴</h2>

          {loading && (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="card animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-2/3 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                </div>
              ))}
            </div>
          )}

          {!loading && earnings.length === 0 && (
            <div className="card text-center py-10">
              <p className="text-3xl mb-2">💸</p>
              <p className="text-gray-500 text-sm">まだ報酬はありません</p>
              <p className="text-gray-400 text-xs mt-1">仕事を完了すると報酬が追加されます</p>
            </div>
          )}

          <div className="space-y-3">
            {earnings.map((earning) => {
              const status = STATUS_MAP[earning.status];
              return (
                <div key={earning.id} className="card flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">{earning.task.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {format(new Date(earning.createdAt), 'M月d日', { locale: ja })}
                      <span className={`ml-2 font-medium ${status.color}`}>{status.label}</span>
                    </p>
                  </div>
                  <p className="font-bold text-gray-900 ml-3">¥{earning.amount.toLocaleString()}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </WorkerLayout>
  );
}
