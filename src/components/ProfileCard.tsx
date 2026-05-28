import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Lock, Sparkles, Mic, Eye, EyeOff, User as LucideUser, Coffee, Zap, MapPin, Check } from 'lucide-react';
import { generateAvatarGradient } from '../utils/imageUtils';

interface ProfileCardProps {
  profile: UserProfile;
  onViewDetails: (id: string) => void;
  onStartChat: (id: string) => void;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({ 
  profile, 
  onViewDetails, 
  onStartChat 
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const getLevelInfo = (level: number) => {
    switch(level) {
        case 0: return { label: 'Level 1: Blind', blur: 'blur-[80px] scale-110', icon: EyeOff, nextThreshold: 100 };
        case 1: return { label: 'Level 2: Umrisse', blur: 'blur-[50px] scale-105', icon: Mic, nextThreshold: 250 };
        case 2: return { label: 'Level 3: Konturen', blur: 'blur-[25px]', icon: Eye, nextThreshold: 450 };
        case 3: return { label: 'Level 4: Fokus', blur: 'blur-[8px]', icon: Sparkles, nextThreshold: 700 };
        case 4: return { label: 'Level 5: Reveal', blur: 'blur-0', icon: Check, nextThreshold: 700 };
        default: return { label: 'Level 1: Blind', blur: 'blur-[80px]', icon: EyeOff, nextThreshold: 100 };
    }
  };

  const levelInfo = getLevelInfo(profile.revealLevel);
  const currentXp = profile.currentXp || 0;
  
  let progressPercent = 0;
  const thresholds = [0, 100, 250, 450, 700];
  const prevThreshold = thresholds[profile.revealLevel] || 0;
  const threshold = thresholds[profile.revealLevel + 1] || 700;
  
  if (profile.revealLevel < 4) {
      const needed = threshold - prevThreshold;
      const currentInLevel = currentXp - prevThreshold;
      progressPercent = Math.min(100, Math.max(0, (currentInLevel / needed) * 100));
  } else {
      progressPercent = 100;
  }

  return (
    <div 
      className="relative w-full aspect-[3/4.2] rounded-[2.5rem] overflow-hidden shadow-2xl bg-stone-900 border border-white/5 transition-all duration-700 hover:shadow-rose-500/10 hover:border-rose-500/20 cursor-pointer group"
      onClick={() => onViewDetails(profile.id)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="absolute inset-0 transition-transform duration-1000 group-hover:scale-110">
          {(profile.images || []).length > 0 ? (
              <img 
                src={profile.images[0]} 
                alt="Profil" 
                className={`w-full h-full object-cover transition-all duration-1000 ${levelInfo.blur} opacity-60`}
              />
          ) : (
              <div 
                className={`w-full h-full transition-all duration-1000 ${levelInfo.blur} opacity-60`}
                style={{ background: generateAvatarGradient(profile.name || 'User') }}
              />
          )}
      </div>
      
      <div className="absolute inset-0 bg-gradient-to-b from-stone-950/20 via-transparent to-stone-950 z-10" />
      <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent z-10" />

      <div className="absolute top-5 inset-x-5 flex justify-between items-start z-20 pointer-events-none">
          <div className="bg-stone-950/60 backdrop-blur-xl px-3 py-1.5 rounded-2xl border border-white/10 flex items-center gap-2 shadow-2xl pointer-events-auto transition-transform hover:scale-105">
            <Sparkles size={12} className="text-rose-400" />
            <span className="text-[11px] font-black text-white">{profile.matchPercentage}% Match</span>
          </div>

          {profile.isLowEnergyMode && (
            <div className="bg-rose-500/20 backdrop-blur-xl px-3 py-1.5 rounded-2xl border border-rose-500/30 flex items-center gap-2 shadow-lg pointer-events-auto animate-pulse">
                <Coffee size={12} className="text-rose-300" />
                <span className="text-[9px] font-black text-rose-100 uppercase tracking-widest">Ruhemodus</span>
            </div>
          )}
      </div>

      <div className="absolute bottom-0 w-full p-6 flex flex-col gap-4 z-20">
        <div className="flex flex-col">
            <div className="flex items-center gap-2">
                <h2 className={`text-2xl font-black text-white tracking-tight transition-all duration-700 ${profile.revealLevel === 0 ? 'blur-[10px] opacity-20 select-none' : profile.revealLevel === 1 ? 'blur-[5px] opacity-50 select-none' : profile.revealLevel === 2 ? 'blur-[2px] opacity-80' : ''}`}>
                    {(() => {
                        if (profile.revealLevel >= 3) return `${profile.name || 'Anonym'}, ${profile.age}`;
                        const pid = profile.id || 'unknown';
                        const pname = profile.name || 'Anonym';
                        const seedVal = pid.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
                        let charArr = pname.split('');
                        if (charArr.length < 5) charArr.push(['✧', '✦', '✶', '﹡'][seedVal % 4]);
                        for (let i = charArr.length - 1; i > 0; i--) {
                            const j = (seedVal + i) % (i + 1);
                            [charArr[i], charArr[j]] = [charArr[j], charArr[i]];
                        }
                        return charArr.join('');
                    })()}
                </h2>
                {profile.revealLevel >= 4 && <div className="p-1 bg-rose-500 rounded-full shadow-[0_0_10px_rgba(244,63,94,0.5)]"><Check size={10} className="text-white" strokeWidth={4} /></div>}
            </div>
            <div className="flex items-center gap-1.5 text-stone-400 mt-1">
                <MapPin size={10} className="text-rose-500/60" />
                <p className="text-[10px] font-black uppercase tracking-widest text-stone-300">
                    {(profile.location || '').split(',').map(s => s.trim())[2] || (profile.location || '').split(',')[0]}
                </p>
                {profile.revealLevel >= 1 && profile.revealBits?.fact1 && (
                    <div className="flex items-center gap-1 ml-auto bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 animate-fade-in">
                        <Coffee size={8} className="text-emerald-400" />
                        <span className="text-[7px] font-black text-emerald-400 uppercase tracking-tighter truncate max-w-[60px]">{profile.revealBits.fact1}</span>
                    </div>
                )}
            </div>
        </div>

        <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-lg transition-colors ${currentXp > 0 ? 'bg-rose-500/20 text-rose-400' : 'bg-stone-800 text-stone-500'}`}>
                        <levelInfo.icon size={12} strokeWidth={3} />
                    </div>
                    <span className="text-[10px] font-black text-stone-300 uppercase tracking-[0.2em]">
                        {levelInfo.label}
                    </span>
                </div>
                
                {profile.revealLevel < 4 && (
                    <div className="text-[9px] text-stone-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
                         <Zap size={10} className="text-rose-500 animate-pulse"/> 
                         <span>{threshold - currentXp} XP</span>
                    </div>
                )}
            </div>

            <div className="flex gap-1.5 h-1.5 w-full px-0.5 items-center">
                {[0, 1, 2, 3].map((level) => {
                    const isActive = level <= profile.revealLevel;
                    const isCurrent = level === profile.revealLevel;
                    return (
                        <div key={level} className="h-full flex-1 bg-stone-800/60 rounded-full overflow-hidden backdrop-blur-sm relative border border-white/5">
                             <div 
                                className={`h-full w-full transition-all duration-1000 ease-out origin-left ${
                                    isActive && !isCurrent ? 'bg-rose-500/40' : 
                                    isCurrent ? 'bg-gradient-to-r from-rose-500 to-rose-400' : 
                                    'bg-transparent'
                                }`}
                                style={{
                                    transform: isActive && !isCurrent ? 'scaleX(1)' : 
                                               isCurrent ? `scaleX(${progressPercent / 100})` : 
                                               'scaleX(0)',
                                }}
                            />
                        </div>
                    );
                })}
            </div>
        </div>

        <div className="flex gap-3 mt-2">
            <button 
                onClick={(e) => {
                    e.stopPropagation();
                    onStartChat(profile.id);
                }}
                className={`flex-1 py-4 rounded-[1.25rem] font-black text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all backdrop-blur-xl border shadow-2xl active:scale-95 ${
                    currentXp > 0 
                    ? 'bg-rose-500 text-white border-rose-400 shadow-rose-500/20 hover:bg-rose-400' 
                    : 'bg-stone-800/40 text-stone-300 border-white/10 hover:bg-stone-800 hover:text-white'
                }`}
            >
                {currentXp > 0 ? 'Weiterschreiben' : 'Chatten'}
            </button>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onViewDetails(profile.id);
                }}
                className="p-4 rounded-[1.25rem] bg-stone-800/40 text-stone-400 border border-white/10 hover:bg-stone-800 hover:text-rose-400 transition-all active:scale-90 shadow-2xl"
            >
                <LucideUser size={18} />
            </button>
        </div>
      </div>
    </div>
  );
};