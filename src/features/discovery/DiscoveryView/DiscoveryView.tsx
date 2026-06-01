import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserProfile } from '../../../types';
import { ProfileCard } from '../ProfileCard/ProfileCard';
import { Filter, Sparkles, Zap, User as LucideUser } from 'lucide-react';

interface DiscoveryViewProps {
  users: UserProfile[];
  points: number;
  onViewDetails: (id: string) => void;
  onStartChat: (id: string) => void;
  onLike: (id: string) => Promise<{ matched: boolean }>;
  onPass: (id: string) => Promise<void>;
  filterMatches?: boolean;
  onToggleFilter?: () => void;
}

export const DiscoveryView: React.FC<DiscoveryViewProps> = ({
  users = [],
  onViewDetails,
  onStartChat,
  onLike,
  onPass,
  filterMatches = false,
  onToggleFilter,
}) => {
  const { t } = useTranslation();
  const displayedUsers = filterMatches ? (users || []).filter((u) => (u.matchPercentage || 0) >= 75) : users || [];

  const [matchToast, setMatchToast] = useState<{ name: string } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  const handleLike = async (id: string): Promise<void> => {
    const target = displayedUsers.find((u) => u.id === id);
    const res = await onLike(id);
    if (res.matched) {
      setMatchToast({ name: target?.name || '' });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setMatchToast(null), 2000);
    }
  };

  return (
    <div className="min-h-full bg-stone-950 pb-32 animate-fade-in relative overflow-hidden">
      {matchToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-rose-500 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-rose-500/30 border border-rose-400 animate-fade-in pointer-events-none max-w-[90%]">
          <p className="text-xs font-black uppercase tracking-widest text-center">{t('discovery.match.toastTitle')}</p>
          <p className="text-[10px] text-rose-100 text-center mt-1">{t('discovery.match.toastBody', { name: matchToast.name })}</p>
        </div>
      )}
      {/* Ambient Hintergrund-Effekte */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-rose-500/5 to-transparent pointer-events-none" />
      <div className="absolute top-20 right-[-10%] w-64 h-64 bg-emerald-500/5 blur-[80px] rounded-full pointer-events-none" />

      <div className="max-w-2xl mx-auto px-6 pt-12 space-y-10 relative z-10">
        {/* Header Area */}
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={14} className="text-rose-500 opacity-60" />
              <span className="text-[10px] text-stone-500 uppercase tracking-[0.3em] font-black">{t('discovery.recommendations')}</span>
            </div>
            <h1 className="text-4xl font-black text-white uppercase tracking-tighter">{t('discovery.title')}</h1>
            <p className="text-stone-500 text-xs font-bold uppercase tracking-widest mt-1">{t('discovery.subtitle')}</p>
          </div>

          {onToggleFilter && (
            <button
              onClick={onToggleFilter}
              className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95 ${
                filterMatches ? 'bg-rose-500 text-white border-rose-400 shadow-rose-500/20' : 'bg-stone-900 border-stone-800 text-stone-400 hover:border-rose-500/30'
              }`}
            >
              <Filter size={14} />
              {filterMatches ? t('discovery.topMatches') : t('discovery.all')}
            </button>
          )}
        </div>

        {/* Info Banner für das Level-System (Gamification Teaser) */}
        {!filterMatches && (users || []).length > 0 && (
          <div className="bg-gradient-to-r from-stone-900 to-rose-950/30 border border-rose-500/20 rounded-3xl p-5 flex items-center gap-4 shadow-2xl relative overflow-hidden group transition-all hover:border-rose-500/40">
            <div className="p-3 bg-rose-500 rounded-2xl text-white shadow-lg shadow-rose-500/20 group-hover:scale-110 transition-transform">
              <Zap size={20} className="fill-white" />
            </div>
            <div className="flex-1">
              <p className="text-white text-xs font-black uppercase tracking-wider">{t('discovery.tipTitle')}</p>
              <p className="text-stone-400 text-[10px] leading-relaxed mt-0.5">{t('discovery.tipBody')}</p>
            </div>
            <div className="absolute top-0 right-0 p-6 bg-rose-500/5 blur-xl rounded-full" />
          </div>
        )}

        {/* Grid Layout */}
        <div className="grid grid-cols-1 gap-8 pt-2">
          {displayedUsers.map((user) => (
            <ProfileCard
              key={user.id}
              profile={user}
              mode="discover"
              onViewDetails={onViewDetails}
              onStartChat={onStartChat}
              onLike={handleLike}
              onPass={onPass}
            />
          ))}

          {displayedUsers.length === 0 && (
            <div className="bg-stone-900/40 border border-stone-800 border-dashed rounded-[3rem] py-20 flex flex-col items-center gap-4 text-center px-10">
              <div className="p-4 bg-stone-800 rounded-full text-stone-600">
                <LucideUser size={40} />
              </div>
              <div>
                <p className="text-stone-300 font-bold uppercase tracking-widest text-sm">{t('discovery.emptyTitle')}</p>
                <p className="text-stone-500 text-xs mt-2 leading-relaxed">{t('discovery.emptyBody')}</p>
              </div>
              {filterMatches && (
                <button
                  onClick={onToggleFilter}
                  className="mt-4 px-6 py-3 bg-stone-800 hover:bg-stone-700 text-rose-400 text-xs font-black uppercase tracking-widest rounded-2xl transition-all"
                >
                  {t('discovery.disableFilter')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
