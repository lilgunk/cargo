import { useRef, useState } from 'react';
import { NaStykKick, type NaStykKickHandle } from '../components/NaStykKick';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthFailure, useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import type { Lang } from '../i18n/translations';
import { Eye, EyeOff, MailCheck } from 'lucide-react';

type Mode = 'login' | 'register' | 'forgot';
type Notice = { kind: 'confirm' | 'reset'; email: string } | null;

// no flag emoji: Windows shows them as plain letters ("PL PL")
const LANG_NAMES: Record<Lang, string> = { ru: 'Русский', pl: 'Polski', en: 'English' };
const LANGS: Lang[] = ['pl', 'ru', 'en'];

const AUTH_INPUT =
  'w-full h-12 px-4 rounded-control bg-[#F1F5FE] border border-[#D5DFF5] text-[15px] text-[#000D38] placeholder:text-[#4A5679]/70 focus:outline-none focus:border-[#0052FF] focus:bg-white transition-colors';

export default function AuthPage() {
  const { login, register, resendConfirmation, requestPasswordReset, linkError } = useAuth();
  const { t, lang, setLang } = useSettings();
  const navigate = useNavigate();
  const kick = useRef<NaStykKickHandle>(null);

  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState(() => (linkError ? t.auth_link_invalid : ''));
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [resent, setResent] = useState(false);
  const [loading, setLoading] = useState(false);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError('');
    setUnconfirmed(false);
    setNotice(null);
    setResent(false);
    setPassword('');
  };

  const errorText = (err: unknown) => {
    if (err instanceof AuthFailure) return t[`auth_err_${err.code}`];
    return t.auth_err_unknown;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setUnconfirmed(false);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/app');
      } else if (mode === 'register') {
        if (password.length < 8) { setError(t.auth_err_weak_password); return; }
        const mustConfirm = await register(name, email, password);
        if (mustConfirm) setNotice({ kind: 'confirm', email });
        else navigate('/app');
      } else {
        await requestPasswordReset(email);
        setNotice({ kind: 'reset', email });
      }
    } catch (err: unknown) {
      setError(errorText(err));
      if (err instanceof AuthFailure && err.code === 'email_not_confirmed') setUnconfirmed(true);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    try {
      await resendConfirmation(notice?.email ?? email);
      setResent(true);
    } catch (err: unknown) {
      setError(errorText(err));
    }
  };

  return (
    <div className="h-dvh overflow-y-auto bg-white text-[#000D38] [color-scheme:light] flex flex-col lg:grid lg:grid-cols-2">
      {/* Mobile compact brand strip on top */}
      <div
        aria-hidden="true"
        className="lg:hidden bg-navy text-white px-5 pt-5 pb-4 flex items-center justify-between gap-4 overflow-hidden relative flex-shrink-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 75% 55%, rgba(0, 82, 255, 0.25), transparent 60%), linear-gradient(rgba(163,188,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(163,188,255,0.06) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 32px 32px, 32px 32px',
        }}
      >
        <div className="relative z-10 min-w-0">
          <div className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-white">
            {t.auth_hero_title}
          </div>
          <p className="hidden sm:block text-[13px] text-[#C2D0F5] mt-1 leading-snug max-w-[280px]">
            {t.auth_hero_sub}
          </p>
        </div>
        <img
          src="/brand/login-van.webp"
          alt=""
          className="relative z-10 w-44 h-auto flex-shrink-0 select-none"
          style={{
            maskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, black 78%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, black 78%, transparent 100%)',
          }}
        />
      </div>

      {/* Left half (white): Logo animation + language switcher + form aligned along one left edge */}
      <div className="flex-1 flex flex-col bg-white px-5 sm:px-10 lg:px-14 xl:px-20 py-6 sm:py-8 min-w-0">
        <div className="w-full max-w-[400px] mx-auto flex-1 flex flex-col">
          {/* Top bar aligned with form column */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => kick.current?.play()}
              aria-label="NaStyk"
              title={t.dash_replay}
              className="rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0052FF]"
            >
              <NaStykKick ref={kick} autoPlay showWord={false} className="h-14 sm:h-16 w-auto" />
            </button>

            <div className="flex items-center gap-1 bg-[#F1F5FE] p-1 rounded-control flex-shrink-0">
              {LANGS.map(l => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  aria-label={LANG_NAMES[l]}
                  title={LANG_NAMES[l]}
                  className={`px-2.5 py-1 rounded-lg text-[13px] font-semibold transition-colors ${
                    lang === l
                      ? 'bg-[#0052FF] text-white'
                      : 'text-[#4A5679] hover:text-[#000D38]'
                  }`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Centered form container */}
          <div className="w-full my-auto py-8 sm:py-10">
          {notice ? (
            <div className="rounded-panel border border-[#D5DFF5] bg-[#F1F5FE] p-6" role="status">
              <div className="w-11 h-11 rounded-control bg-[#0052FF] flex items-center justify-center mb-4">
                <MailCheck size={20} className="text-white" />
              </div>
              <h1 className="text-[22px] font-bold text-[#000D38] mb-2">
                {notice.kind === 'confirm' ? t.auth_check_email_title : t.auth_reset_sent_title}
              </h1>
              <p className="text-[15px] text-[#4A5679] mb-1">
                {notice.kind === 'confirm' ? t.auth_check_email_text : t.auth_reset_sent_text}
              </p>
              <p className="text-[15px] font-semibold text-[#000D38] mb-5 break-all">{notice.email}</p>
              {notice.kind === 'confirm' && (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resent}
                  className="text-[14px] text-[#0052FF] hover:underline font-semibold disabled:text-[#4A5679]"
                >
                  {resent ? t.auth_resent : t.auth_resend}
                </button>
              )}
              {error && <div role="alert" className="mt-3 text-[14px] text-[#E3262E] font-medium">{error}</div>}
              <div className="mt-6 pt-4 border-t border-[#D5DFF5]">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-[14px] text-[#4A5679] hover:text-[#000D38] font-semibold"
                >
                  ← {t.auth_back_to_login}
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-[34px] sm:text-[44px] font-bold leading-[1.08] tracking-[-0.02em] text-[#000D38]">
                {mode === 'login'
                  ? t.auth_welcome
                  : mode === 'register'
                    ? t.auth_register_title
                    : t.auth_forgot_title}
              </h1>
              <p className="text-[15px] text-[#4A5679] mt-2 mb-8">
                {mode === 'login'
                  ? t.auth_welcome_sub
                  : mode === 'register'
                    ? t.auth_register_sub
                    : t.auth_forgot_sub}
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-[14px] font-medium text-[#000D38] mb-1.5">
                      {t.auth_name}
                    </label>
                    <input
                      id="auth-name"
                      autoComplete="name"
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder={t.auth_name_placeholder}
                      required
                      className={AUTH_INPUT}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-[14px] font-medium text-[#000D38] mb-1.5">
                    {t.auth_email}
                  </label>
                  <input
                    id="auth-email"
                    autoComplete="email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    required
                    className={AUTH_INPUT}
                  />
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <label htmlFor="auth-password" className="block text-[14px] font-medium text-[#000D38] mb-1.5">
                      {t.auth_password}
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        aria-describedby={mode === 'register' ? 'auth-password-hint' : undefined}
                        type={showPass ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        minLength={mode === 'register' ? 8 : undefined}
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        className={`${AUTH_INPUT} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(v => !v)}
                        aria-label={showPass ? t.auth_hide_password : t.auth_show_password}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#4A5679] hover:text-[#000D38] transition-colors"
                      >
                        {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {mode === 'register' && (
                      <p id="auth-password-hint" className="text-[13px] text-[#4A5679] mt-1.5">
                        {t.auth_password_hint}
                      </p>
                    )}
                  </div>
                )}

                {mode === 'login' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[14px] text-[#0052FF] hover:underline font-medium"
                    >
                      {t.auth_forgot}
                    </button>
                  </div>
                )}

                {error && (
                  <div
                    className="bg-[#FDECEE] border border-[#E3262E]/30 rounded-control px-4 py-3 text-[#B8161E] text-[14px]"
                    role="alert"
                  >
                    {error}
                    {unconfirmed && (
                      <button
                        type="button"
                        onClick={async () => { await handleResend(); setNotice({ kind: 'confirm', email }); }}
                        className="block mt-1.5 text-[#0052FF] hover:underline font-semibold"
                      >
                        {t.auth_resend}
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  aria-busy={loading}
                  className="w-full h-12 bg-[#0052FF] hover:bg-[#0043D4] disabled:opacity-60 text-white font-semibold rounded-control text-[15px] transition-colors flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {t.auth_wait}
                    </>
                  ) : mode === 'login' ? (
                    t.auth_login_btn
                  ) : mode === 'register' ? (
                    t.auth_register_btn
                  ) : (
                    t.auth_send_reset
                  )}
                </button>
              </form>

              <p className="text-[14px] text-[#4A5679] text-center mt-6">
                {mode === 'login' ? t.auth_no_account : t.auth_have_account}{' '}
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                  className="text-[#0052FF] hover:underline font-semibold"
                >
                  {mode === 'login' ? t.auth_go_register : t.auth_go_login}
                </button>
              </p>
            </>
          )}
          </div>
        </div>
      </div>

      {/* Right half (#000D38): Brand slogan + isometric cutaway van on faint technical grid */}
      <div
        aria-hidden="true"
        className="hidden lg:flex flex-col items-center justify-center bg-navy text-white relative overflow-hidden px-12 py-12"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 62%, rgba(0, 82, 255, 0.25), transparent 56%), linear-gradient(rgba(163,188,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(163,188,255,0.06) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 40px 40px, 40px 40px',
        }}
      >
        <div className="relative z-10 w-full max-w-[600px] text-center">
          <h2 className="text-[clamp(34px,3.2vw,48px)] font-bold leading-[1.08] tracking-[-0.02em] text-white">
            {t.auth_hero_title}
          </h2>
          <p className="text-[15px] text-[#C2D0F5] mt-3 max-w-md mx-auto leading-relaxed">
            {t.auth_hero_sub}
          </p>
          <img
            src="/brand/login-van.webp"
            alt=""
            className="w-full h-auto max-h-[450px] object-contain mx-auto mt-6 select-none"
            style={{
              maskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, black 78%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, black 78%, transparent 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
