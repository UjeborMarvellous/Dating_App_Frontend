import React from 'react';
import { useTranslation } from 'react-i18next';
import { UserProfile, ChatSession } from '../../../types';
import { MessageCircle, Coffee, Mic, Gamepad2, BrainCircuit } from 'lucide-react';
import { generateAvatarGradient } from '../../../utils/imageUtils';
import { getBlurClass, scrambleName } from '../../../hooks';
import { isOnline } from '../../../lib/presence';
import { m, listContainer, listItem } from '../../../lib/motion';

interface MatchesViewProps {
  chats: ChatSession[];
  users: UserProfile[];
  onOpenChat: (partnerId: string) => void;
  onOpenDetail: (partnerId: string) => void;
}

export const MatchesView: React.FC<MatchesViewProps> = ({ chats, users, onOpenChat, onOpenDetail }) => {
  const { t } = useTranslation();
  return (
  <div className="px-2 pt-6 pb-32 bg-stone-950 min-h-full">
      <h1 className="text-3xl font-black text-white uppercase tracking-tighter mb-6">{t('matches.title')}</h1>
      <m.div className="space-y-4" variants={listContainer} initial="initial" animate="animate">
          {chats.length === 0 ? (
              <div className="py-20 text-center space-y-4 opacity-40">
                  <MessageCircle size={48} className="mx-auto text-stone-700" />
                  <p className="text-stone-500 font-bold uppercase tracking-widest text-xs">{t('matches.empty')}</p>
              </div>
          ) : [...chats].sort((a, b) => b.lastActive - a.lastActive).map(chat => {
              const partner = users.find(u => u.id === chat.partnerId);
              if(!partner) return null;

              return (
                  <m.div key={chat.id} variants={listItem} onClick={() => onOpenChat(partner.id)} className="flex items-center gap-5 p-5 bg-stone-900/40 border border-white/5 rounded-[2.5rem] cursor-pointer hover:bg-stone-900/60 transition-all shadow-xl group relative">
                      <div className="relative shrink-0 z-10">
                          <div
                              onClick={(e) => { e.stopPropagation(); onOpenDetail(partner.id); }}
                              className="w-16 h-16 rounded-[1.5rem] overflow-hidden border-2 border-white/10 shadow-lg group-hover:scale-105 transition-transform"
                          >
                              {(partner.images || []).length > 0 ? (
                                  <img src={partner.images[0]} className={`w-full h-full object-cover transition-all duration-500 ${getBlurClass(partner.revealLevel, 'backdropMedium')}`} />
                              ) : (
                                  <div className="w-full h-full opacity-30" style={{ background: generateAvatarGradient(partner.name || 'User') }} />
                              )}
                          </div>
                          {!partner.isLowEnergyMode && isOnline(partner.lastSeen) && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-stone-900 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
                          )}
                      </div>
                      <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center mb-1.5">
                              <div className="flex items-center gap-2">
                                  <h3 className={`text-white font-black text-base tracking-tight transition-all duration-700 ${getBlurClass(partner.revealLevel, 'nameSmall')}`}>
                                      {scrambleName(partner.name, partner.id, partner.revealLevel)}
                                  </h3>
                                  {partner.isLowEnergyMode && (
                                      <Coffee size={14} className="text-rose-400 animate-pulse" />
                                  )}
                              </div>
                              <span className="text-[10px] text-stone-600 font-black uppercase tracking-tighter">{new Date(chat.lastActive).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </div>
                          <div className="flex items-center gap-1.5 transition-all duration-300">
                              {(() => {
                                  const lastMsg = chat.messages[chat.messages.length - 1];
                                  if (!lastMsg) return <p className="text-xs font-bold text-stone-600 uppercase tracking-widest">{t('matches.writeSomething')}</p>;

                                  if (lastMsg.type === 'audio') return (
                                      <div className="flex items-center gap-1.5 text-rose-400">
                                          <Mic size={12} strokeWidth={3} />
                                          <span className="text-xs font-black italic tracking-wide">"{t('matches.preview.voice')}"</span>
                                      </div>
                                  );
                                  if (lastMsg.type === 'challenge') return (
                                      <div className="flex items-center gap-1.5 text-purple-400">
                                          <Gamepad2 size={12} strokeWidth={3} />
                                          <span className="text-xs font-black italic tracking-wide">"{t('matches.preview.challenge')}"</span>
                                      </div>
                                  );
                                  if (lastMsg.type === 'deep_question') return (
                                      <div className="flex items-center gap-1.5 text-amber-400">
                                          <BrainCircuit size={12} strokeWidth={3} />
                                          <span className="text-xs font-black italic tracking-wide">"{t('matches.preview.deepQuestion')}"</span>
                                      </div>
                                  );

                                  const content = lastMsg.text;
                                  const maxLength = 35;
                                  const displayText = content.length > maxLength ? `"${content.substring(0, maxLength)}.."` : `"${content}"`;

                                  return (
                                      <p className={`text-xs font-medium italic leading-relaxed ${chat.unreadCount > 0 ? 'text-rose-400' : 'text-stone-500'}`}>
                                          {displayText}
                                      </p>
                                  );
                              })()}
                          </div>
                      </div>
                      {chat.unreadCount > 0 && (
                          <div className="bg-rose-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-lg shadow-rose-500/40 animate-pulse">
                              {chat.unreadCount}
                          </div>
                      )}
                  </m.div>
              );
          })}
      </m.div>
  </div>
  );
};
