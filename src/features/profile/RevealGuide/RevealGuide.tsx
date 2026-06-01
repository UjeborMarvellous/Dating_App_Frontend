import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Zap, TrendingUp, Shield, Lock, User as LucideUser, Heart, Check } from 'lucide-react';

const STEPS = [
  { step: 1, icon: <Lock size={12} /> },
  { step: 2, icon: <LucideUser size={12} /> },
  { step: 3, icon: <TrendingUp size={12} /> },
  { step: 4, icon: <Heart size={12} /> },
  { step: 5, icon: <Check size={12} />, active: true },
];

export const RevealGuide: React.FC = () => {
  const { t } = useTranslation();
  const [showMechanics, setShowMechanics] = useState(false);

  return (
    <div
      className={`overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] border rounded-3xl shadow-2xl relative ${showMechanics ? 'bg-gradient-to-b from-stone-900 via-stone-900 to-rose-950/20 border-rose-500/30 ring-1 ring-rose-500/20' : 'bg-stone-900/40 border-stone-800/60 hover:border-rose-500/30 shadow-md'}`}
    >
      {showMechanics && (
        <>
          <div className="absolute top-0 left-1/4 w-32 h-32 bg-rose-600/10 blur-[60px] rounded-full pointer-events-none" />
          <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-emerald-600/10 blur-[60px] rounded-full pointer-events-none" />
        </>
      )}

      <button onClick={() => setShowMechanics(!showMechanics)} className="w-full p-5 flex items-center justify-between group relative z-10 transition-all">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-2xl transition-all duration-500 ${showMechanics ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/40 scale-110' : 'bg-stone-800 text-stone-500'}`}>
            <Zap size={20} className={showMechanics ? 'fill-white' : ''} />
          </div>
          <div className="text-left">
            <h3 className={`font-black text-sm uppercase tracking-wider transition-colors ${showMechanics ? 'text-white' : 'text-stone-300'}`}>{t('profile.mechanics.title')}</h3>
            <div className="flex items-center gap-2">
              <span className="flex h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
              <p className="text-stone-500 text-[10px] uppercase tracking-[0.15em] font-black">{t('profile.mechanics.subtitle')}</p>
            </div>
          </div>
        </div>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-500 ${showMechanics ? 'bg-rose-500/20 text-rose-300 rotate-180' : 'bg-stone-800 text-stone-500'}`}>
          <span className="text-xs">▼</span>
        </div>
      </button>

      <div className={`transition-all duration-700 ease-in-out ${showMechanics ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'}`}>
        <div className="px-6 pb-8 space-y-10 relative z-10">
          <div className="space-y-6 pt-4">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-1.5 bg-rose-500/10 rounded-lg text-rose-400">
                <TrendingUp size={14} />
              </div>
              <h4 className="text-[11px] text-rose-200 uppercase tracking-[0.2em] font-black">{t('profile.mechanics.path')}</h4>
            </div>
            <div className="relative ml-4 space-y-0">
              <div className="absolute left-[13px] top-4 bottom-4 w-[2px] bg-gradient-to-b from-stone-800 via-rose-500/40 to-rose-500" />
              {STEPS.map((item) => (
                <div key={item.step} className="relative flex gap-6 pb-8 last:pb-0 group/step">
                  <div
                    className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${item.active ? 'bg-rose-500 border-rose-400 shadow-lg shadow-rose-500/50 scale-125' : 'bg-stone-900 border-stone-700 group-hover/step:border-rose-500/50'}`}
                  >
                    <span className={`text-[10px] font-black ${item.active ? 'text-white' : 'text-stone-500 group-hover/step:text-rose-300'}`}>{item.step}</span>
                  </div>
                  <div
                    className={`flex-1 p-4 rounded-2xl border transition-all duration-500 ${item.active ? 'bg-rose-500/10 border-rose-500/30 shadow-lg shadow-rose-950/20' : 'bg-stone-950/40 border-stone-800/60 group-hover/step:bg-stone-800/60'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <p className={`text-xs font-black uppercase tracking-wider ${item.active ? 'text-rose-200' : 'text-stone-300'}`}>{t(`profile.mechanics.steps.${item.step}.title`)}</p>
                      <div className={`px-2 py-0.5 rounded-md text-[8px] font-bold uppercase tracking-tighter ${item.active ? 'bg-rose-500 text-white' : 'bg-stone-800 text-stone-500'}`}>{t(`profile.mechanics.steps.${item.step}.status`)}</div>
                    </div>
                    <p className="text-stone-500 text-[11px] leading-relaxed">{t(`profile.mechanics.steps.${item.step}.desc`)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="pt-4">
            <div className="bg-stone-950/60 border border-stone-800/80 rounded-3xl p-6 space-y-6 relative overflow-hidden shadow-inner">
              <div className="absolute top-0 right-0 p-4 bg-emerald-500/5 blur-2xl rounded-full" />
              <div className="flex items-center gap-3 mb-2">
                <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400">
                  <Shield size={14} />
                </div>
                <h4 className="text-[11px] text-emerald-400/80 uppercase tracking-[0.2em] font-black">{t('profile.mechanics.fairPlay')}</h4>
              </div>
              <div className="grid grid-cols-1 gap-5">
                <div className="flex gap-4 items-start group/rule">
                  <div className="w-1.5 h-12 bg-emerald-500/20 rounded-full transition-all group-hover/rule:bg-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]" />
                  <p className="text-stone-400 text-[11px] leading-relaxed">
                    <span className="text-stone-200 font-black block mb-1 text-xs uppercase tracking-tighter">{t('profile.mechanics.rules.respectTitle')}</span>
                    {t('profile.mechanics.rules.respectBody')}
                  </p>
                </div>
                <div className="flex gap-4 items-start group/rule">
                  <div className="w-1.5 h-12 bg-rose-500/20 rounded-full transition-all group-hover/rule:bg-rose-500/40 shadow-[0_0_10px_rgba(244,63,94,0.2)]" />
                  <p className="text-stone-400 text-[11px] leading-relaxed">
                    <span className="text-stone-200 font-black block mb-1 text-xs uppercase tracking-tighter">{t('profile.mechanics.rules.activeTitle')}</span>
                    {t('profile.mechanics.rules.activeBody')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
