'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface LoginForm {
  email: string;
  password: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    setError('');
    try {
      const res = await authApi.login(data);
      setAuth(res.data.user, res.data.token);

      if (res.data.user.role === 'WORKER') router.push('/worker/tasks');
      else router.push('/client/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'ログインに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-white flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* ロゴ */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-lg">SW</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">おかえりなさい</h1>
          <p className="text-gray-500 text-sm mt-1">Silent Work にログイン</p>
        </div>

        <div className="card">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">メールアドレス</label>
              <input
                type="email"
                className="input-field"
                placeholder="your@email.com"
                {...register('email', { required: 'メールアドレスを入力してください' })}
              />
              {errors.email && (
                <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="label">パスワード</label>
              <input
                type="password"
                className="input-field"
                placeholder="••••••••"
                {...register('password', { required: 'パスワードを入力してください' })}
              />
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-center"
            >
              {loading ? 'ログイン中...' : 'ログイン'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            アカウントをお持ちでない方は{' '}
            <Link href="/register" className="text-primary-600 font-medium hover:underline">
              新規登録
            </Link>
          </p>
        </div>

        {/* デモ用ログイン情報 */}
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-100 rounded-xl text-sm text-yellow-700">
          <p className="font-medium mb-1">🧪 デモ用アカウント</p>
          <p>ワーカー: worker@example.com / password123</p>
          <p>クライアント: client@example.com / password123</p>
        </div>
      </div>
    </div>
  );
}
