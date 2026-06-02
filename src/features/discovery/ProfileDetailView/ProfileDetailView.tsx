import React from 'react';
import { useTranslation } from 'react-i18next';
import { UserProfile } from '../../../types';
import { ArrowLeft, Star, MapPin, Coffee, Gamepad2, MessageCircle, Lock } from 'lucide-react';
import { generateAvatarGradient } from '../../../utils/imageUtils';
import { getBlurClass, scrambleName } from '../../../hooks';
import { isOnline } from '../../../lib/presence';
import { CompatibilityChart } from '../../compatibility/CompatibilityChart/CompatibilityChart';
import { m, listContainer, listItem, pressTap } from '../../../lib/motion';

interface ProfileDetailViewProps {
  user: UserProfile;
  onBack: () => void;
  onStartChat: () => void;
}

export const ProfileDetailView: React.FC<ProfileDetailViewProps> = ({ user, onBack, onStartChat }) => {
  const { t } = useTranslation();
  const hasImage = user.images && user.images.length > 0;

  return (
    <div className="pb-32 bg-stone-950 min-h-full animate-fade-in relative">
      <div className="relative h-64 w-full overflow-hidden">
          <m.button {...pressTap} onClick={onBack} className="absolute top-6 left-6 z-20 p-3 bg-black/20 backdrop-blur-xl border border-white/5 rounded-2xl text-white hover:bg-black/40 transition-all shadow-2xl">
              <ArrowLeft size={24} strokeWidth={2.5}/>
          </m.button>

          {hasImage ? (
              <img src={user.images[0]} className={`w-full h-full object-cover transition-all duration-1000 ${getBlurClass(user.revealLevel, 'backdropLarge')} scale-110`} />
          ) : (
              <div className="w-full h-full opacity-30" style={{ background: generateAvatarGradient(user.name || 'User') }} />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />
          <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/10 blur-[80px] rounded-full pointer-events-none" />

          <div className="absolute bottom-0 left-0 w-full px-2 pt-16 pb-8 bg-gradient-to-t from-stone-950 to-transparent">
              <div className="flex items-center gap-3 mb-1">
                  <h1 className={`text-4xl font-black text-white uppercase tracking-tighter transition-all duration-700 ${getBlurClass(user.revealLevel, 'name')}`}>
                      {scrambleName(user.name, user.id, user.revealLevel)}{user.revealLevel >= 2 ? `, ${user.age}` : ''}
                  </h1>
                  {!user.isLowEnergyMode && isOnline(user.lastSeen) && (
                      <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
                  )}
              </div>
              <div className="flex items-center gap-4 mb-3">
                  <div className="flex items-center gap-2 text-rose-400 font-black uppercase tracking-widest text-[10px]">
                      <Star size={12} fill="currentColor" className="animate-pulse" />
                      {t('detail.soulmate', { percent: user.matchPercentage })}
                  </div>
                  <div className="flex items-center gap-1.5 text-stone-400 font-black uppercase tracking-widest text-[10px]">
                      <MapPin size={12} className="text-rose-500/60" />
                      {(user.location || '').split(',').map(s => s.trim())[2] || (user.location || '').split(',')[0]}
                  </div>
              </div>
          </div>
      </div>

      <m.div className="px-2 space-y-8 -mt-6 relative z-10" variants={listContainer} initial="initial" animate="animate">
          {/* Über mich - Progressive Reveal */}
          <m.div variants={listItem} className="bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 border border-stone-800/80 rounded-[2rem] p-6 shadow-2xl relative overflow-hidden group transition-all duration-500 flex flex-col items-center">
              <div className="absolute top-0 right-0 p-12 bg-rose-500/5 blur-[80px] rounded-full -mr-16 -mt-16 pointer-events-none transition-all group-hover:bg-rose-500/10" />

              <div className="flex items-center gap-2 w-full mb-3 relative z-10">
                  <div className="w-1 h-4 bg-rose-500 rounded-full shadow-[0_0_10px_rgba(244,63,94,0.4)]" />
                  <h3 className="text-stone-400 text-[9px] font-black uppercase tracking-[0.2em]">{t('detail.about')}</h3>
              </div>

              <div className="relative py-1 px-4 flex flex-col items-center text-center">
                  <span className="text-rose-500/10 text-3xl font-serif absolute -left-1 -top-2 pointer-events-none select-none">“</span>
                  <p className="text-stone-200 text-base md:text-lg leading-relaxed italic font-medium relative z-10 px-2 whitespace-pre-wrap">
                      {(() => {
                          const bio = user.bio || t('detail.bioFallback');
                          if (user.revealLevel === 0) return `${bio.substring(0, 30)}...`;
                          if (user.revealLevel < 4) return `${bio.substring(0, Math.max(30, Math.floor(bio.length * (user.revealLevel / 4))))}...`;
                          return bio;
                      })()}
                  </p>
                  <span className="text-rose-500/10 text-3xl font-serif leading-none mt-1 pointer-events-none select-none self-end">”</span>
              </div>
              {user.revealLevel < 4 && (
                  <div className="mt-4 px-3 py-1 bg-stone-950/50 border border-white/5 rounded-full">
                      <p className="text-[8px] font-black text-rose-500/60 uppercase tracking-[0.2em] animate-pulse">
                          {t('detail.fillGaps', { level: user.revealLevel + 1 })}
                      </p>
                  </div>
              )}
          </m.div>

          {/* Fun Facts - Reveal System */}
          <m.div variants={listItem} className="space-y-4">
              <div className="flex items-center justify-between px-1">
                  <h3 className="text-[10px] font-black text-stone-500 uppercase tracking-[0.3em]">{t('detail.facts')}</h3>
                  <div className="flex gap-1">
                      {[1, 2, 3].map(i => (
                          <div key={i} className={`w-1.5 h-1.5 rounded-full ${user.revealLevel >= i ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-stone-800'}`} />
                      ))}
                  </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                  {/* Fact 1 - Comfort Food (Unlocked at Level 1) */}
                  <div className={`p-5 rounded-[1.5rem] border transition-all duration-700 ${user.revealLevel >= 1 ? 'bg-stone-900 border-emerald-500/20 shadow-xl' : 'bg-stone-950 border-white/5 opacity-40 grayscale blur-[1px]'}`}>
                      <div className="flex items-center gap-4">
                          <div className={`p-2.5 rounded-xl ${user.revealLevel >= 1 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-stone-800 text-stone-600'}`}>
                              {user.revealLevel >= 1 ? <Coffee size={18} /> : <Lock size={18} />}
                          </div>
                          <div className="flex-1 min-w-0">
                              <p className="text-[8px] font-black text-stone-500 uppercase tracking-widest mb-0.5">{t('detail.comfortFood')}</p>
                              <p className="text-sm font-bold text-stone-200 truncate">
                                  {user.revealLevel >= 1 ? (user.revealBits?.fact1 || t('detail.notProvided')) : t('detail.unlockedAt', { level: 2 })}
                              </p>
                          </div>
                      </div>
                  </div>

                  {/* Fact 2 - Sonntag (Unlocked at Level 2) */}
                  <div className={`p-5 rounded-[1.5rem] border transition-all duration-700 ${user.revealLevel >= 2 ? 'bg-stone-900 border-rose-500/20 shadow-xl' : 'bg-stone-950 border-white/5 opacity-40 grayscale blur-[1px]'}`}>
                      <div className="flex items-center gap-4">
                          <div className={`p-2.5 rounded-xl ${user.revealLevel >= 2 ? 'bg-rose-500/10 text-rose-400' : 'bg-stone-800 text-stone-600'}`}>
                              {user.revealLevel >= 2 ? <Gamepad2 size={18} /> : <Lock size={18} />}
                          </div>
                          <div className="flex-1 min-w-0">
                              <p className="text-[8px] font-black text-stone-500 uppercase tracking-widest mb-0.5">{t('detail.sunday')}</p>
                              <p className="text-sm font-bold text-stone-200 truncate">
                                  {user.revealLevel >= 2 ? (user.revealBits?.fact2 || t('detail.notProvided')) : t('detail.unlockedAt', { level: 3 })}
                              </p>
                          </div>
                      </div>
                  </div>

                  {/* Fact 3 - Traumziel (Unlocked at Level 3) */}
                  <div className={`p-5 rounded-[1.5rem] border transition-all duration-700 ${user.revealLevel >= 3 ? 'bg-stone-900 border-amber-500/20 shadow-xl' : 'bg-stone-950 border-white/5 opacity-40 grayscale blur-[1px]'}`}>
                      <div className="flex items-center gap-4">
                          <div className={`p-2.5 rounded-xl ${user.revealLevel >= 3 ? 'bg-amber-500/10 text-amber-400' : 'bg-stone-800 text-stone-600'}`}>
                              {user.revealLevel >= 3 ? <MapPin size={18} /> : <Lock size={18} />}
                          </div>
                          <div className="flex-1 min-w-0">
                              <p className="text-[8px] font-black text-stone-500 uppercase tracking-widest mb-0.5">{t('detail.dreamTrip')}</p>
                              <p className="text-sm font-bold text-stone-200 truncate">
                                  {user.revealLevel >= 3 ? (user.revealBits?.fact3 || t('detail.notProvided')) : t('detail.unlockedAt', { level: 4 })}
                              </p>
                          </div>
                      </div>
                  </div>
              </div>
          </m.div>

          <m.div variants={listItem} className="bg-stone-900/40 rounded-[2.5rem] p-6 border border-stone-800 shadow-xl overflow-hidden relative">
              <div className="absolute top-[-10%] left-[-10%] w-32 h-32 bg-emerald-500/5 blur-[40px] rounded-full" />
              <CompatibilityChart data={user.compatRadar ?? []} />
          </m.div>

          <m.div variants={listItem} className="pt-2 pb-10">
              <m.button {...pressTap} onClick={onStartChat} className="w-full py-5 rounded-[2rem] bg-gradient-to-r from-rose-500 to-rose-600 text-white font-black uppercase tracking-[0.3em] text-xs transition-all shadow-xl shadow-rose-500/20 hover:from-rose-400 hover:to-rose-500 flex items-center justify-center gap-3">
                  {user.currentXp ? t('detail.continueChat') : t('detail.startChat')}
                  <MessageCircle size={18} strokeWidth={3} />
              </m.button>
          </m.div>
      </m.div>
    </div>
  );
};
