import React from 'react';
import { UserProfile } from '../types';
import { ProfileCard } from './ProfileCard';
import { Filter, Sparkles, Zap, User as LucideUser } from 'lucide-react';

interface DiscoveryViewProps {
  users: UserProfile[];
  points: number; 
  onViewDetails: (id: string) => void;
  onStartChat: (id: string) => void;
  filterMatches?: boolean;
  onToggleFilter?: () => void;
}

export const DiscoveryView: React.FC<DiscoveryViewProps> = ({
  users = [],
  onViewDetails,
  onStartChat,
  filterMatches = false,
  onToggleFilter
}) => {
  const displayedUsers = filterMatches 
    ? (users || []).filter(u => (u.matchPercentage || 0) >= 75)
    : (users || []);

  return (
    <div className="min-h-full bg-stone-950 pb-32 animate-fade-in relative overflow-hidden">
      {/* Ambient Hintergrund-Effekte */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-rose-500/5 to-transparent pointer-events-none" />
      <div className="absolute top-20 right-[-10%] w-64 h-64 bg-emerald-500/5 blur-[80px] rounded-full pointer-events-none" />

      <div className="max-w-2xl mx-auto px-6 pt-12 space-y-10 relative z-10">
        {/* Header Area */}
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-1">
                <Sparkles size={14} className="text-rose-500 opacity-60" />
                <span className="text-[10px] text-stone-500 uppercase tracking-[0.3em] font-black">Empfehlungen</span>
            </div>
            <h1 className="text-4xl font-black text-white uppercase tracking-tighter">Entdecken</h1>
            <p className="text-stone-500 text-xs font-bold uppercase tracking-widest mt-1">Ruhige Seelen in deiner Nähe</p>
          </div>
          
          {onToggleFilter && (
              <button 
                  onClick={onToggleFilter}
                  className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95 ${
                      filterMatches 
                      ? 'bg-rose-500 text-white border-rose-400 shadow-rose-500/20' 
                      : 'bg-stone-900 border-stone-800 text-stone-400 hover:border-rose-500/30'
                  }`}
              >
                  <Filter size={14} />
                  {filterMatches ? 'Top Matches' : 'Alle'}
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
                    <p className="text-white text-xs font-black uppercase tracking-wider">Tipp: Schreib zuerst!</p>
                    <p className="text-stone-400 text-[10px] leading-relaxed mt-0.5">Durch Chats erhöhst du dein Reveal-Level und schaltest die Bilder deines Gegenübers frei.</p>
                </div>
                <div className="absolute top-0 right-0 p-6 bg-rose-500/5 blur-xl rounded-full" />
            </div>
        )}

        {/* Grid Layout */}
        <div className="grid grid-cols-1 gap-8 pt-2">
          {displayedUsers.map(user => (
            <ProfileCard
              key={user.id}
              profile={user}
              onViewDetails={onViewDetails}
              onStartChat={onStartChat}
            />
          ))}
          
          {displayedUsers.length === 0 && (
            <div className="bg-stone-900/40 border border-stone-800 border-dashed rounded-[3rem] py-20 flex flex-col items-center gap-4 text-center px-10">
              <div className="p-4 bg-stone-800 rounded-full text-stone-600">
                <LucideUser size={40} />
              </div>
              <div>
                <p className="text-stone-300 font-bold uppercase tracking-widest text-sm">Keine Profile</p>
                <p className="text-stone-500 text-xs mt-2 leading-relaxed">Wir konnten keine passenden Profile in deinem Umkreis finden. Probiere es mit anderen Filtern.</p>
              </div>
              {filterMatches && (
                  <button onClick={onToggleFilter} className="mt-4 px-6 py-3 bg-stone-800 hover:bg-stone-700 text-rose-400 text-xs font-black uppercase tracking-widest rounded-2xl transition-all">
                      Filter deaktivieren
                  </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};