'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { login, register } from '@/lib/store';

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isRegister) {
      if (!displayName.trim()) {
        setError('表示名を入力してください');
        return;
      }
      const result = register(email, password, displayName.trim());
      if (!result.ok) {
        setError(result.error || 'エラーが発生しました');
        return;
      }
    } else {
      const result = login(email, password);
      if (!result.ok) {
        setError(result.error || 'エラーが発生しました');
        return;
      }
    }
    router.push('/home');
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#1a1d21' }}>
      <div className="max-w-md w-full" style={{ animation: 'fade-in-up 0.6s ease-out forwards' }}>
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 relative" style={{ background: '#1264a3' }}>
            <span className="text-3xl" style={{ animation: 'mascot-bounce 2s ease-in-out infinite' }}>&#x26BE;</span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight" style={{ animation: 'fade-in 0.8s ease-out forwards' }}>CatchBall</h1>
          <p className="text-gray-400 mt-1 text-sm" style={{ animation: 'fade-in 1s ease-out forwards' }}>ボールを投げて、チームで回そう</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-xl shadow-2xl p-8" style={{ animation: 'scale-in 0.4s ease-out forwards' }}>
          <h2 className="text-xl font-bold text-gray-900 text-center mb-1">
            {isRegister ? 'アカウント作成' : 'ログイン'}
          </h2>
          <p className="text-gray-500 text-center text-sm mb-6">
            {isRegister ? '新しいワークスペースへようこそ' : 'ワークスペースにサインイン'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">表示名</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className="w-full border-2 border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition-all focus:shadow-[0_0_0_3px_rgba(18,100,163,0.15)]"
                  placeholder="山田太郎"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">メールアドレス</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full border-2 border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition-all focus:shadow-[0_0_0_3px_rgba(18,100,163,0.15)]"
                placeholder="name@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">パスワード</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={4}
                className="w-full border-2 border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition-all focus:shadow-[0_0_0_3px_rgba(18,100,163,0.15)]"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2" style={{ animation: 'wiggle 0.3s ease-in-out' }}>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              className="w-full text-white rounded-lg py-2.5 font-semibold text-sm transition-all shadow-sm active:scale-[0.98] hover:shadow-md"
              style={{ background: '#007a5a' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#005e45')}
              onMouseLeave={e => (e.currentTarget.style.background = '#007a5a')}
            >
              {isRegister ? 'アカウントを作成 🚀' : 'サインイン →'}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs text-gray-400 uppercase">
              <span className="bg-white px-3">or</span>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={() => { setIsRegister(!isRegister); setError(''); }}
              className="text-sm font-medium transition-all hover:scale-105"
              style={{ color: '#1264a3' }}
            >
              {isRegister ? '既にアカウントをお持ちの方はサインイン →' : '新規アカウントを作成 →'}
            </button>
          </div>
        </div>

        {/* Fun footer */}
        <p className="text-center text-gray-600 text-xs mt-6" style={{ animation: 'fade-in 1.2s ease-out forwards' }}>
          &#x26BE; ボールを抱え込まず、どんどん投げよう
        </p>
      </div>
    </div>
  );
}
