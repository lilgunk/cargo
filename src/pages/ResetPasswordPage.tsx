import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { AuthFailure, useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';

const RESET_INPUT =
  'w-full h-12 px-4 pr-12 rounded-control bg-[#F1F5FE] border border-[#D5DFF5] text-[15px] text-[#000D38] placeholder:text-[#4A5679]/70 focus:outline-none focus:border-[#0052FF] focus:bg-white transition-colors';

/** Opened from the password-reset e-mail: Supabase has already signed the user in from the link. */
export default function ResetPasswordPage() {
  const { user, passwordRecovery, updatePassword } = useAuth();
  const { t } = useSettings();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const canReset = passwordRecovery || !!user;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { setError(t.auth_err_weak_password); return; }
    setError('');
    setSaving(true);
    try {
      await updatePassword(password);
      navigate('/app', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof AuthFailure ? t[`auth_err_${err.code}`] : t.auth_err_unknown);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-dvh overflow-y-auto bg-white text-[#000D38] [color-scheme:light] flex flex-col lg:grid lg:grid-cols-2">
      {/* Left half: white form */}
      <div className="flex-1 flex flex-col px-5 sm:px-10 lg:px-14 xl:px-20 py-6 sm:py-8">
        <div className="w-full max-w-[400px] mx-auto flex-1 flex flex-col">
          <div>
            <img src="/brand/nastyk-logo.webp" alt="NaStyk" className="h-9 w-auto select-none" />
          </div>

          <div className="w-full my-auto py-10">
          <div className="w-12 h-12 rounded-control bg-[#F1F5FE] text-[#0052FF] flex items-center justify-center mb-5">
            <KeyRound size={22} />
          </div>
          <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.1] tracking-[-0.02em] text-[#000D38]">
            {t.auth_new_password_title}
          </h1>

          {!canReset ? (
            <>
              <p className="text-[15px] text-[#4A5679] mt-3 mb-7 leading-relaxed">{t.auth_reset_invalid}</p>
              <button
                type="button"
                onClick={() => navigate('/login', { replace: true })}
                className="w-full h-12 rounded-control bg-[#0052FF] hover:bg-[#0043D4] text-white text-[15px] font-semibold transition-colors"
              >
                {t.auth_back_to_login}
              </button>
            </>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <p className="text-[15px] text-[#4A5679] mb-6">{t.auth_new_password_sub}</p>
              <div>
                <label htmlFor="reset-password" className="block text-[14px] font-medium text-[#000D38] mb-1.5">
                  {t.auth_password}
                </label>
                <div className="relative">
                  <input
                    id="reset-password"
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    autoFocus
                    className={RESET_INPUT}
                  />
                  <button
                    type="button"
                    onClick={() => setShow(s => !s)}
                    aria-label={show ? t.auth_hide_password : t.auth_show_password}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#4A5679] hover:text-[#000D38]"
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="text-[13px] text-[#4A5679] mt-1.5">{t.auth_password_hint}</p>
              </div>
              {error && (
                <div className="bg-[#FDECEE] border border-[#E3262E]/30 rounded-control px-4 py-3 text-[#B8161E] text-[14px]" role="alert">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={saving}
                className="w-full h-12 rounded-control bg-[#0052FF] hover:bg-[#0043D4] disabled:opacity-60 text-white text-[15px] font-semibold transition-colors"
              >
                {saving ? t.auth_wait : t.auth_new_password_btn}
              </button>
            </form>
          )}
          </div>
        </div>
      </div>

      {/* Right half: navy visual */}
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
