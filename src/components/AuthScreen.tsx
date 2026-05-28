import React, { useState } from 'react';
import { Sparkles, ArrowRight, EyeOff, Eye, ShieldCheck, Lock, Mail, Check, X, Loader } from 'lucide-react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebaseConfig';

interface AuthScreenProps {
  onLogin: (user: any) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && !agreedToTerms) return;
    setLoading(true);
    setError(null);

    try {
      let userCredential;
      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
      }
      onLogin(userCredential.user);
    } catch (err: any) {
      console.error("Auth Error:", err);
      let errorMessage = "Ein Fehler ist aufgetreten.";
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        errorMessage = "Email oder Passwort falsch.";
      } else if (err.code === 'auth/email-already-in-use') {
        errorMessage = "Diese Email wird bereits verwendet.";
      } else if (err.code === 'auth/weak-password') {
        errorMessage = "Das Passwort ist zu schwach.";
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full w-full bg-stone-950 relative overflow-hidden flex flex-col items-center p-6 md:p-8">
      {/* Ambient Hintergrund-Glows */}
      <div className="absolute top-[-10%] right-[-10%] w-[100%] h-[70%] bg-rose-600/10 blur-[120px] pointer-events-none rounded-full animate-pulse-slow" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[80%] h-[50%] bg-emerald-600/5 blur-[100px] pointer-events-none rounded-full" />

      {/* Brand / Logo Sektion - Komprimiert */}
      <div className="mt-auto mb-6 text-center z-10 animate-fade-in flex flex-col items-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-[2rem] bg-gradient-to-br from-stone-900 to-stone-950 border border-white/10 shadow-2xl mb-4 relative group">
          <div className="absolute inset-0 bg-rose-500/20 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
          <Sparkles className="text-rose-400 w-8 h-8 relative z-10 animate-pulse-slow" />
        </div>
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter mb-1">Reveal</h1>
        <div className="flex items-center gap-2 justify-center">
            <div className="h-px w-6 bg-stone-800" />
            <p className="text-stone-500 text-[8px] font-black uppercase tracking-[0.4em]">Deep Dating</p>
            <div className="h-px w-6 bg-stone-800" />
        </div>
      </div>

      {/* Auth Container - Komprimiertes Padding und Spacing */}
      <div className="w-full max-w-md bg-stone-900/40 backdrop-blur-2xl border border-white/5 rounded-[2.5rem] p-6 md:p-8 shadow-2xl z-10 animate-slide-up relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-500/40 to-transparent" />
        
        {/* Toggle Switch */}
        <div className="flex p-1 bg-stone-950/50 rounded-2xl border border-white/5 mb-6">
          <button 
            onClick={() => { setIsLogin(false); setError(null); }}
            className={`flex-1 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all ${!isLogin ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-stone-500 hover:text-stone-300'}`}
          >
            Registrieren
          </button>
          <button 
             onClick={() => { setIsLogin(true); setError(null); }}
             className={`flex-1 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all ${isLogin ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-stone-500 hover:text-stone-300'}`}
          >
            Anmelden
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 ml-1">
                <Mail size={10} className="text-rose-500/60" />
                <label className="text-[9px] text-stone-500 font-black uppercase tracking-widest">Email</label>
            </div>
            <input 
              type="email" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@beispiel.de"
              className="w-full bg-stone-950/50 border border-stone-800 rounded-xl px-4 py-3 text-stone-100 placeholder-stone-700 focus:outline-none focus:border-rose-500/50 transition-all text-sm font-medium shadow-inner"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 ml-1">
                <Lock size={10} className="text-rose-500/60" />
                <label className="text-[9px] text-stone-500 font-black uppercase tracking-widest">Passwort</label>
            </div>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-stone-950/50 border border-stone-800 rounded-xl px-4 py-3 text-stone-100 placeholder-stone-700 focus:outline-none focus:border-rose-500/50 transition-all text-sm font-medium shadow-inner"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-3 text-stone-600 hover:text-rose-400 transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl animate-shake">
              <X size={12} className="text-rose-400" strokeWidth={3} />
              <p className="text-rose-200 text-[10px] font-bold tracking-tight">{error}</p>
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
              <label className="text-[9px] text-stone-500 leading-tight font-bold uppercase tracking-wider select-none cursor-pointer" onClick={() => setAgreedToTerms(!agreedToTerms)}>
                Ich bin 18+ und stimme den <span className="text-rose-400">Nutzungsbedingungen</span> zu.
              </label>
            </div>
          )}

          <button 
            type="submit"
            disabled={loading || (!isLogin && !agreedToTerms)}
            className="w-full py-4 mt-2 rounded-xl font-black uppercase tracking-[0.2em] text-[10px] flex items-center justify-center gap-2 transition-all bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-xl shadow-rose-500/20 hover:from-rose-400 hover:to-rose-500 active:scale-95 disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed group"
          >
            {loading ? (
              <Loader className="animate-spin w-4 h-4" />
            ) : (
              <>
                <span>{isLogin ? 'Willkommen zurück' : 'Reise beginnen'}</span> 
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" strokeWidth={3} />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Footer / Info - Komprimiert */}
      <div className="mt-6 mb-auto space-y-2 text-center z-10 max-w-xs animate-fade-in delay-500">
        <div className="flex items-center gap-2 justify-center">
            <ShieldCheck size={12} className="text-emerald-500/60" />
            <span className="text-[8px] text-stone-600 font-black uppercase tracking-[0.3em]">End-to-End Verschlüsselt</span>
        </div>
        <p className="text-[8px] text-stone-700 font-bold uppercase tracking-widest leading-relaxed">
          Privatsphäre steht an erster Stelle.
        </p>
      </div>
    </div>
  );
};