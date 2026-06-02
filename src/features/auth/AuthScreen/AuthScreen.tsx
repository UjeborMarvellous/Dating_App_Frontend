import React, { useRef, useState } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { Turnstile } from 'react-turnstile';
import type { BoundTurnstileObject } from 'react-turnstile';
import { EyeOff, Eye, ShieldCheck, Check, X } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ApiError } from '../../../services/api/client';
import { passwordChecks } from '../../../lib/validation';
import { Button, Input, LanguageChooser } from '../../../components';

interface AuthScreenProps {
  onLogin: () => void;
}

type AuthErrorKey =
  | 'generic'
  | 'invalidCredentials'
  | 'emailInUse'
  | 'weakPassword'
  | 'invalidEmail'
  | 'captchaFailed'
  | 'tooManyAttempts';

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<BoundTurnstileObject | null>(null);

  const checks = passwordChecks(password);
  const showChecklist = !isLogin && (passwordFocused || password.length > 0);

  // The Turnstile token is single-use; after a failed submit force a fresh one so
  // the next attempt doesn't get rejected as "timeout-or-duplicate".
  const resetTurnstile = () => {
    setTurnstileToken(null);
    turnstileRef.current?.reset();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && !agreedToTerms) return;
    if (!turnstileToken) return;
    setLoading(true);
    setErrorKey(null);

    try {
      if (isLogin) {
        await login(email, password, turnstileToken);
      } else {
        await register(email, password, turnstileToken);
      }
      onLogin();
    } catch (err) {
      console.error('Auth Error:', err);
      let key: AuthErrorKey = 'generic';
      if (err instanceof ApiError) {
        if (err.code === 'invalid_credentials') key = 'invalidCredentials';
        else if (err.code === 'email_in_use') key = 'emailInUse';
        else if (err.code === 'weak_password') key = 'weakPassword';
        else if (err.code === 'invalid_email') key = 'invalidEmail';
        else if (err.code === 'captcha_failed') key = 'captchaFailed';
        else if (err.code === 'too_many_attempts') key = 'tooManyAttempts';
        else if (err.code === 'validation_error' && !isLogin) key = 'weakPassword';
      }
      setErrorKey(key);
      resetTurnstile();
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin((v) => !v);
    setErrorKey(null);
  };

  const checklistRows: { key: keyof typeof checks; ok: boolean }[] = [
    { key: 'length', ok: checks.length },
    { key: 'upper', ok: checks.upper },
    { key: 'lower', ok: checks.lower },
    { key: 'digit', ok: checks.digit },
  ];

  return (
    <div className="h-full w-full bg-stone-950 relative overflow-x-hidden overflow-y-auto custom-scrollbar flex flex-col px-6 py-8">
      {/* Ambient background glows */}
      <div className="absolute top-[-10%] right-[-15%] w-[85%] h-[50%] bg-rose-600/10 blur-[120px] pointer-events-none rounded-full" />
      <div className="absolute bottom-[-10%] left-[-15%] w-[70%] h-[40%] bg-rose-900/10 blur-[100px] pointer-events-none rounded-full" />

      <LanguageChooser className="absolute top-5 right-5 z-20" />

      {/* Title + form group — vertically centered in the space above the footer */}
      <div className="relative z-10 flex-1 flex flex-col justify-center">
      {/* Title — the action is the headline (logo lives on the splash now) */}
      <div className="mb-10">
        <h1 className="text-4xl font-black text-white tracking-tight leading-none">
          {isLogin ? t('auth.login') : t('auth.register')}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          variant="underline"
          type="email"
          name="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
        />

        <Input
          variant="underline"
          type={showPassword ? 'text' : 'password'}
          name="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onFocus={() => setPasswordFocused(true)}
          onBlur={() => setPasswordFocused(false)}
          label={t('auth.password.label')}
          placeholder="••••••••"
          rightAdornment={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-stone-500 hover:text-rose-400 transition-colors"
              aria-label={t('auth.password.label')}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />

        {/* Live password rule checklist (register only) */}
        {showChecklist && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            {checklistRows.map((row) => (
              <div key={row.key} className="flex items-center gap-2">
                {row.ok ? (
                  <Check size={12} className="text-emerald-400 shrink-0" strokeWidth={4} />
                ) : (
                  <X size={12} className="text-stone-600 shrink-0" strokeWidth={4} />
                )}
                <span className={`text-[10px] font-medium ${row.ok ? 'text-emerald-300' : 'text-stone-500'}`}>
                  {t(`auth.password.rules.${row.key}`)}
                </span>
              </div>
            ))}
          </div>
        )}

        {errorKey && (
          <div className="flex items-center gap-2 text-rose-300">
            <X size={14} className="shrink-0" strokeWidth={3} />
            <p className="text-xs font-medium">{t(`auth.errors.${errorKey}`)}</p>
          </div>
        )}

        {!isLogin && (
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => setAgreedToTerms(!agreedToTerms)}
              className={`mt-0.5 min-w-[20px] h-5 rounded-md border flex items-center justify-center transition-all ${agreedToTerms ? 'bg-rose-500 border-rose-400' : 'bg-transparent border-stone-700'}`}
            >
              {agreedToTerms && <Check size={12} className="text-white" strokeWidth={4} />}
            </button>
            <label
              className="text-xs text-stone-500 leading-snug select-none cursor-pointer"
              onClick={() => setAgreedToTerms(!agreedToTerms)}
            >
              <Trans i18nKey="auth.agree" components={{ terms: <span className="text-rose-400" /> }} />
            </label>
          </div>
        )}

        {/* Cloudflare Turnstile (Managed) — invisible for most users, only
            challenges suspicious sessions. Submit stays disabled until it
            produces a token. */}
        {TURNSTILE_SITE_KEY ? (
          <div className="flex justify-center pt-1">
            <Turnstile
              sitekey={TURNSTILE_SITE_KEY}
              theme="dark"
              onVerify={(token, bound) => {
                turnstileRef.current = bound;
                setTurnstileToken(token);
              }}
              onExpire={() => setTurnstileToken(null)}
              onError={() => setTurnstileToken(null)}
            />
          </div>
        ) : (
          <p className="text-center text-[10px] text-amber-400/70 font-medium">{t('auth.captcha.loading')}</p>
        )}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={loading}
          disabled={loading || !turnstileToken || (!isLogin && !agreedToTerms)}
          className="py-4 rounded-2xl text-xs tracking-[0.2em] mt-2"
        >
          {isLogin ? t('auth.welcomeBack') : t('auth.startJourney')}
        </Button>
      </form>

      </div>

      {/* Mode switch + trust footer */}
      <div className="relative z-10 pt-8 space-y-6">
        <p className="text-center text-sm">
          <span className="text-stone-500 font-medium">
            {isLogin ? t('auth.switchToRegister') : t('auth.switchToLogin')}{' '}
          </span>
          <button
            type="button"
            onClick={switchMode}
            className="text-rose-400 font-bold hover:text-rose-300 transition-colors"
          >
            {isLogin ? t('auth.register') : t('auth.login')}
          </button>
        </p>

        <div className="flex items-center justify-center gap-2">
          <ShieldCheck size={12} className="text-stone-600" />
          <span className="text-[9px] text-stone-600 font-black uppercase tracking-[0.3em]">{t('auth.encrypted')}</span>
        </div>
      </div>
    </div>
  );
};
