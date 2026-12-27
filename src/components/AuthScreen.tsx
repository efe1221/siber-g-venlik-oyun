import React, { useRef, useState } from 'react';
import { Eye, EyeOff, Terminal } from 'lucide-react';
import { UtopianBinaryBackground } from './UtopianBinaryBackground';

interface AuthScreenProps {
  initialMessage?: string;
  onLoginOrRegister: (
    username: string,
    password: string
  ) => { ok: boolean; message: string };
}

export function AuthScreen({
  initialMessage = '',
  onLoginOrRegister,
}: AuthScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'cyan' | 'red' | 'green';
  }>(
    initialMessage
      ? { text: initialMessage, tone: 'cyan' }
      : { text: '', tone: 'cyan' }
  );

  const userInputRef = useRef<HTMLInputElement | null>(null);
  const passInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onLoginOrRegister(username, password);
    if (!res.ok) {
      setFeedback({ text: res.message, tone: 'red' });
      return;
    }
    setFeedback({ text: res.message, tone: 'green' });
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-5 py-10 sm:px-8 lg:px-14">
      <UtopianBinaryBackground intensity="hero" />

      <main className="relative z-10 mx-auto grid w-full max-w-[1180px] grid-cols-1 items-center gap-12 lg:grid-cols-[1.2fr_440px] lg:gap-14">
        {/* Left Hero Column — exact copy from LoginScene */}
        <section className="max-w-[600px]">
          <div className="mb-4 h-[3px] w-14 rounded-full bg-[#41E1FF]" />

          <div className="flex items-center gap-2.5">
            <Terminal className="h-5 w-5 text-[#41E1FF]" />
            <p className="text-[20px] font-bold tracking-[0.06em] text-[#41E1FF]">
              SİBER SİMÜLATÖR
            </p>
          </div>
          <p className="mt-1.5 text-sm text-[#B8D0E6]">
            Siber Güvenlik Operasyon ve Terminal Simülasyonu
          </p>

          <h1 className="mt-8 text-3xl font-bold leading-[1.2] tracking-tight text-[#F2F9FF] sm:text-[40px] sm:leading-[1.18]">
            Komut satırından siber
            <span className="block text-[#41E1FF]">saldırı ve savunma</span>
            operasyonlarını yönetin.
          </h1>

          <p className="mt-6 max-w-[540px] text-[15px] leading-[1.7] text-[#B8D0E6]">
            Kendi operatör hesabınla giriş yaparak kaldığın yerden devam et.
            <br />
            20 seviyelik gerçek komut satırı operasyonları, sanal dosya sistemi
            <br />
            ve rozet sistemiyle siber reflekslerini geliştir.
          </p>
        </section>

        {/* Right Login Card — matches LoginScene panel styling */}
        <section className="w-full rounded-xl border border-[#508FB0] bg-[#05162B]/94 p-8 shadow-[0_24px_64px_rgba(0,8,22,0.65)] sm:p-9">
          <h2 className="text-[26px] font-bold tracking-tight text-[#F2F9FF]">
            GİRİŞ YAP
          </h2>
          <p className="mt-1 text-sm text-[#B8D0E6]">
            Kişisel operatör hesabına eriş
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-username"
                className="mb-2 block text-sm font-medium text-[#F2F9FF]"
              >
                Kullanıcı Adı
              </label>
              <input
                ref={userInputRef}
                id="login-username"
                type="text"
                autoComplete="username"
                maxLength={18}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (feedback.tone === 'red') {
                    setFeedback({ text: '', tone: 'cyan' });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && username.trim().length > 0 && password.length === 0) {
                    e.preventDefault();
                    passInputRef.current?.focus();
                  }
                }}
                placeholder="Örn: analist_01"
                className="h-11 w-full rounded-md border-2 border-[#3E6C91] bg-[#08141F] px-3.5 text-[15px] text-[#F2F9FF] placeholder-[#6B8AA6] outline-none transition-colors focus:border-[#41E1FF]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-sm font-medium text-[#F2F9FF]"
              >
                Şifre
              </label>
              <div className="relative">
                <input
                  ref={passInputRef}
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  maxLength={18}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (feedback.tone === 'red') {
                      setFeedback({ text: '', tone: 'cyan' });
                    }
                  }}
                  placeholder="En az 3 karakter"
                  className="h-11 w-full rounded-md border-2 border-[#3E6C91] bg-[#08141F] pl-3.5 pr-11 text-[15px] text-[#F2F9FF] placeholder-[#6B8AA6] outline-none transition-colors focus:border-[#41E1FF]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B8D0E6] transition-colors hover:text-[#41E1FF]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 h-12 w-full rounded-md bg-[#41E1FF] text-[18px] font-bold tracking-[0.04em] text-[#02141E] transition-colors hover:bg-[#2FACDE] focus:outline-none focus:ring-2 focus:ring-[#41E1FF]/50"
            >
              OTURUMU AÇ
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-[#8BA9C4]">
            Yeni bir kullanıcı adı girersen hesabın otomatik oluşturulur.
          </p>

          {feedback.text && (
            <p
              role={feedback.tone === 'red' ? 'alert' : 'status'}
              className={`mt-4 text-center text-sm font-medium ${
                feedback.tone === 'red'
                  ? 'text-[#FF6987]'
                  : feedback.tone === 'green'
                    ? 'text-[#50FFBE]'
                    : 'text-[#41E1FF]'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
