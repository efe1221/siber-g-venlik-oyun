import React, { useEffect, useState } from 'react';
import { ArrowRight, KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { loginDemoOperator, loginOperator, registerOperator } from '../lib/database';
import type { OperatorProfile } from '../types/simulator';

interface AuthScreenProps {
  onAuthenticated: (profile: OperatorProfile) => void;
}

const BACKDROP_URL = '/src/assets/images/soc_command_backdrop_1798373056166.jpg';

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    document.body.dataset.state = 'title';
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result =
      mode === 'login'
        ? loginOperator(username, password)
        : registerOperator(username, password);

    if (!result.ok || !result.profile) {
      setError(result.error ?? 'Oturum açılamadı.');
      return;
    }

    onAuthenticated(result.profile);
  };

  const handleDemoStart = () => {
    setError(null);
    const demo = loginDemoOperator();
    onAuthenticated(demo);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#090D16] text-slate-100 flex items-center">
      {/* Full-bleed atmospheric backdrop with measured dark scrim */}
      <div className="absolute inset-0 pointer-events-none select-none">
        {!imgFailed ? (
          <img
            src={BACKDROP_URL}
            alt="Siber güvenlik operasyon merkezi"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-center opacity-55"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#090D16] via-[#0F172A] to-[#0B111E]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#090D16] via-[#090D16]/90 to-[#090D16]/45" />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-6 py-12 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left: Emblem & concise overview over calm negative space */}
        <section className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-3.5">
            <svg
              viewBox="0 0 44 44"
              className="h-11 w-11 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M22 3L38 9.5V21.5C38 31.2 31.1 38.6 22 41C12.9 38.6 6 31.2 6 21.5V9.5L22 3Z"
                fill="#0F172A"
                stroke="#38BDF8"
                strokeWidth="2"
              />
              <path
                d="M15 21L20 26L29.5 16.5"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
                CYBER SIMULATOR 132
              </h1>
              <p className="text-sm text-slate-400">
                Siber Güvenlik Operasyon ve Terminal Simülasyonu
              </p>
            </div>
          </div>

          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-50 leading-tight max-w-xl [text-wrap:balance]">
            Gerçekçi siber olaylara müdahale et, kayıtları analiz et ve ağı savun.
          </h2>

          <p className="text-base text-slate-300 leading-relaxed max-w-lg">
            Kendi operatör hesabınla giriş yaparak kaldığın yerden devam et. 20 aşamalı operasyon,
            canlı komut satırı yan paneli ve rozet sistemiyle savunma reflekslerini geliştir.
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-400 pt-2">
            <span className="tabular-nums text-slate-200 font-medium">20 Görev</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-200 font-medium">Canlı Terminal Paneli</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-slate-200 font-medium">12 Operatör Rozeti</span>
          </div>
        </section>

        {/* Right: Single-elevation operator auth card */}
        <section className="lg:col-span-6 lg:pl-8">
          <div className="w-full max-w-md ml-auto rounded-xl border border-slate-800 bg-[#111827]/95 p-6 sm:p-8 shadow-2xl">
            <div
              role="tablist"
              aria-label="Hesap işlemleri"
              className="grid grid-cols-2 gap-1 rounded-lg bg-[#090D16] p-1 border border-slate-800/80 mb-6"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-md py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Giriş Yap
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-md py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Kayıt Ol
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="auth-username"
                  className="block text-sm font-medium text-slate-300 mb-1.5"
                >
                  Kullanıcı Adı
                </label>
                <input
                  id="auth-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="ör. operator132"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B111E] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-medium text-slate-300 mb-1.5"
                >
                  Şifre
                </label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="En az 4 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B111E] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-950/40 px-3.5 py-2.5 text-sm text-red-200"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] transition-colors"
              >
                {mode === 'login' ? (
                  <>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    Oturumu Aç
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Operatör Hesabı Oluştur
                  </>
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-800" />
              <span className="text-xs text-slate-500">veya</span>
              <div className="h-px flex-1 bg-slate-800" />
            </div>

            <button
              type="button"
              data-start="true"
              onClick={handleDemoStart}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0B111E] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-sky-500/50 hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 transition-colors"
            >
              <span>Demo Operatör ile Hızlı Başla</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="mt-4 text-xs text-slate-400 text-center">
              Demo giriş bilgileri:{' '}
              <span className="font-mono text-slate-300">operator132</span> /{' '}
              <span className="font-mono text-slate-300">siber132</span> · Tüm ilerleme bu
              tarayıcıda yerel olarak saklanır.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
