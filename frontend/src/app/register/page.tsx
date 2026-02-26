'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface RegisterForm {
  name: string;
  email: string;
  password: string;
  role: 'WORKER' | 'CLIENT';
  ndaAccepted: boolean;
}

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const defaultRole = (searchParams.get('role') as 'WORKER' | 'CLIENT') || 'WORKER';

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterForm>({
    defaultValues: { role: defaultRole },
  });

  const selectedRole = watch('role');
  const ndaAccepted = watch('ndaAccepted');

  const onSubmit = async (data: RegisterForm) => {
    if (!data.ndaAccepted) {
      setError('NDAへの同意が必要です');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.register(data);
      // NDA 同意を記録
      localStorage.setItem('token', res.data.token);
      await authApi.acceptNda();

      setAuth({ ...res.data.user, ndaAccepted: true }, res.data.token);

      if (res.data.user.role === 'WORKER') router.push('/worker/tasks');
      else router.push('/client/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '登録に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-lg">SW</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">アカウント作成</h1>
          <p className="text-gray-500 text-sm mt-1">Silent Work に参加する</p>
        </div>

        <div className="card">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* ロール選択 */}
            <div>
              <label className="label">あなたは？</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'WORKER', label: 'ワーカー', desc: '仕事を受ける', icon: '💼' },
                  { value: 'CLIENT', label: 'クライアント', desc: '仕事を依頼する', icon: '🏢' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`relative flex flex-col items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      selectedRole === opt.value
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      value={opt.value}
                      {...register('role')}
                      className="sr-only"
                    />
                    <span className="text-2xl mb-1">{opt.icon}</span>
                    <span className="font-semibold text-sm">{opt.label}</span>
                    <span className="text-xs text-gray-400">{opt.desc}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="label">お名前（ニックネーム可）</label>
              <input
                type="text"
                className="input-field"
                placeholder="やまだ太郎"
                {...register('name', { required: 'お名前を入力してください' })}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="label">メールアドレス</label>
              <input
                type="email"
                className="input-field"
                placeholder="your@email.com"
                {...register('email', { required: 'メールアドレスを入力してください' })}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="label">パスワード（8文字以上）</label>
              <input
                type="password"
                className="input-field"
                placeholder="••••••••"
                {...register('password', {
                  required: 'パスワードを入力してください',
                  minLength: { value: 8, message: '8文字以上で入力してください' },
                })}
              />
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* NDA 同意 */}
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-500 mb-3 leading-relaxed">
                <strong>【秘密保持誓約（NDA）】</strong>
                <br />
                本サービスを通じて知り得た情報（クライアント情報・作業内容・個人情報等）を
                第三者に開示・漏洩しないことに同意します。
                違反した場合は法的責任を負う場合があります。
              </p>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('ndaAccepted')}
                  className="mt-0.5 w-4 h-4 rounded text-primary-600"
                />
                <span className="text-sm font-medium text-gray-700">
                  NDA（秘密保持誓約）に同意します
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !ndaAccepted}
              className="btn-primary w-full text-center"
            >
              {loading ? '登録中...' : 'アカウントを作成する'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            すでにアカウントをお持ちの方は{' '}
            <Link href="/login" className="text-primary-600 font-medium hover:underline">
              ログイン
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
