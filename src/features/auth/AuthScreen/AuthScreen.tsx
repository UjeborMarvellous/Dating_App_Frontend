import React, { useState } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { ArrowRight, EyeOff, Eye, ShieldCheck, Lock, Mail, Check, X } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ApiError } from '../../../services/api/client';
import { Button, Input, LanguageChooser } from '../../../components';

interface AuthScreenProps {
  onLogin: () => void;
}

type AuthErrorKey = 'generic' | 'invalidCredentials' | 'emailInUse' | 'weakPassword';

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && !agreedToTerms) return;
    setLoading(true);
    setErrorKey(null);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password);
      }
      onLogin();
    } catch (err) {
      console.error('Auth Error:', err);
      let key: AuthErrorKey = 'generic';
      if (err instanceof ApiError) {
        if (err.code === 'invalid_credentials') key = 'invalidCredentials';
        else if (err.code === 'email_in_use') key = 'emailInUse';
        else if (err.code === 'validation_error' && !isLogin) key = 'weakPassword';
      }
      setErrorKey(key);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full w-full bg-stone-950 relative overflow-hidden flex flex-col items-center p-6 md:p-8">
      {/* Ambient background glows */}
      <div className="absolute top-[-10%] right-[-10%] w-[100%] h-[70%] bg-rose-600/10 blur-[120px] pointer-events-none rounded-full animate-pulse-slow" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[80%] h-[50%] bg-emerald-600/5 blur-[100px] pointer-events-none rounded-full" />

      <LanguageChooser className="absolute top-4 left-4 z-20" />

      {/* Brand / Logo */}
      <div className="mt-auto mb-6 text-center z-10 animate-fade-in flex flex-col items-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-stone-900 to-stone-950 border border-white/10 shadow-2xl mb-4 relative group overflow-hidden">
          <div className="absolute inset-0 bg-rose-500/20 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
          <img src="/icons/icon-192.png" alt="Reveal" className="w-16 h-16 object-cover rounded-full relative z-10" />
        </div>
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter mb-1">Reveal</h1>
        <div className="flex items-center gap-2 justify-center">
          <div className="h-px w-6 bg-stone-800" />
          <p className="text-stone-500 text-[8px] font-black uppercase tracking-[0.4em]">{t('auth.tagline')}</p>
          <div className="h-px w-6 bg-stone-800" />
        </div>
      </div>

      {/* Auth Container */}
      <div className="w-full max-w-md bg-stone-900/40 backdrop-blur-2xl border border-white/5 rounded-[2.5rem] p-6 md:p-8 shadow-2xl z-10 animate-slide-up relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-500/40 to-transparent" />

        {/* Mode toggle */}
        <div className="flex p-1 bg-stone-950/50 rounded-2xl border border-white/5 mb-6">
          <button
            onClick={() => {
              setIsLogin(false);
              setErrorKey(null);
            }}
            className={`flex-1 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all ${!isLogin ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-stone-500 hover:text-stone-300'}`}
          >
            {t('auth.register')}
          </button>
          <button
            onClick={() => {
              setIsLogin(true);
              setErrorKey(null);
            }}
            className={`flex-1 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all ${isLogin ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-stone-500 hover:text-stone-300'}`}
          >
            {t('auth.login')}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            name="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            label={t('auth.email')}
            leftIcon={<Mail size={10} className="text-rose-500/60" />}
            placeholder={t('auth.emailPlaceholder')}
          />

          <Input
            type={showPassword ? 'text' : 'password'}
            name="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            label={t('auth.password')}
            leftIcon={<Lock size={10} className="text-rose-500/60" />}
            placeholder="••••••••"
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-stone-600 hover:text-rose-400 transition-colors"
                aria-label={t('auth.password')}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            }
          />

          {errorKey && (
            <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
              <X size={12} className="text-rose-400" strokeWidth={3} />
              <p className="text-rose-200 text-[10px] font-bold tracking-tight">{t(`auth.errors.${errorKey}`)}</p>
            </div>
          )}

          {!isLogin && (
            <div className="flex items-start gap-3 px-1 py-1">
              <button
                type="button"
                onClick={() => setAgreedToTerms(!agreedToTerms)}
                className={`mt-0.5 min-w-[18px] h-[18px] rounded-md border transition-all flex items-center justify-center ${agreedToTerms ? 'bg-emerald-500 border-emerald-400 shadow-lg shadow-emerald-500/20' : 'bg-stone-950 border-stone-800'}`}
              >
                {agreedToTerms && <Check size={10} className="text-white" strokeWidth={4} />}
              </button>
              <label
                className="text-[9px] text-stone-500 leading-tight font-bold uppercase tracking-wider select-none cursor-pointer"
                onClick={() => setAgreedToTerms(!agreedToTerms)}
              >
                <Trans i18nKey="auth.agree" components={{ terms: <span className="text-rose-400" /> }} />
              </label>
            </div>
          )}

          <Button
            type="submit"
            fullWidth
            loading={loading}
            disabled={loading || (!isLogin && !agreedToTerms)}
            className="py-4 mt-2 tracking-[0.2em] group"
          >
            <span>{isLogin ? t('auth.welcomeBack') : t('auth.startJourney')}</span>
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" strokeWidth={3} />
          </Button>
        </form>
      </div>

      {/* Footer */}
      <div className="mt-6 mb-auto space-y-2 text-center z-10 max-w-xs animate-fade-in delay-500">
        <div className="flex items-center gap-2 justify-center">
          <ShieldCheck size={12} className="text-emerald-500/60" />
          <span className="text-[8px] text-stone-600 font-black uppercase tracking-[0.3em]">{t('auth.encrypted')}</span>
        </div>
        <p className="text-[8px] text-stone-700 font-bold uppercase tracking-widest leading-relaxed">{t('auth.privacyFirst')}</p>
      </div>
    </div>
  );
};
