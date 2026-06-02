
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, User as LucideUser, LogOut, ArrowLeft, Check, MapPin, Calendar, Heart, Edit2, Sparkles, Trash2, AlertTriangle, Loader, Mail } from 'lucide-react';
import { UserProfile, OnboardingQuestion } from '../../../types';
import { ONBOARDING_STEPS } from '../../../constants';
import { validateLocationWithMaps } from '../../../services/matchService';
import { deleteAccount } from '../../../services/api/account';
import { ApiError } from '../../../services/api/client';
import { useAuth } from '../../../context/AuthContext';
import { m, AnimatePresence, sheetVariants } from '../../../lib/motion';

interface SettingsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  profile: UserProfile;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
}

type SettingsView = 'main' | 'personal' | 'answers' | 'delete_confirm';

export const SettingsMenu: React.FC<SettingsMenuProps> = ({ isOpen, onClose, onLogout, profile, onUpdateProfile }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [currentView, setCurrentView] = useState<SettingsView>('main');
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [tempAnswers, setTempAnswers] = useState<Record<string, any>>({});
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setError] = useState<string | null>(null);
  const [verifyingLocation, setVerifyingLocation] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');

  const handleBack = () => {
    if (editingSection) {
        setEditingSection(null);
    } else {
        setCurrentView('main');
    }
  };

  const startEditing = (sectionId: string) => {
      setEditingSection(sectionId);
      setTempAnswers({ ...profile.onboardingAnswers });
      if (sectionId === 'location_pref') {
          setLocationQuery(profile.onboardingAnswers?.loc_city || profile.location || '');
      }
  };

  const saveEditing = async (sectionId: string) => {
      let finalTempAnswers = { ...tempAnswers };

      // Auto-validate location if not already verified
      if (sectionId === 'location_pref') {
          if (finalTempAnswers.loc_city && !finalTempAnswers.loc_coordinates) {
              setVerifyingLocation(true);
              const result = await validateLocationWithMaps(finalTempAnswers.loc_city);
              setVerifyingLocation(false);
              
              if (result.formattedAddress) {
                  finalTempAnswers.loc_city = result.formattedAddress;
                  finalTempAnswers.loc_coordinates = { lat: result.lat, lng: result.lon };
              } else {
                  setLocationError(true);
                  setTimeout(() => {
                      setTempAnswers({ ...tempAnswers, loc_city: profile.onboardingAnswers?.loc_city || profile.location || '' });
                      setLocationError(false);
                  }, 1500);
                  return; // Stop saving if location invalid
              }
          }
      }

      const updates: Partial<UserProfile> = { onboardingAnswers: finalTempAnswers };
      if (finalTempAnswers.bio !== undefined) {
          updates.bio = finalTempAnswers.bio;
      }
      
      if (sectionId === 'location_pref') {
          if (finalTempAnswers.loc_city) updates.location = finalTempAnswers.loc_city;
          if (finalTempAnswers.loc_coordinates) updates.coordinates = finalTempAnswers.loc_coordinates;
      }

      if (sectionId === 'identity') {
          if (finalTempAnswers.gender) updates.gender = finalTempAnswers.gender;
          if (finalTempAnswers.looking_for) updates.lookingFor = finalTempAnswers.looking_for;
          if (finalTempAnswers.queer_mode !== undefined) updates.queerMode = finalTempAnswers.queer_mode === 'true' || finalTempAnswers.queer_mode === true;
          if (finalTempAnswers.age_range) updates.ageRange = finalTempAnswers.age_range;
      }
      
      onUpdateProfile(updates);
      setEditingSection(null);
  };

  const handleDeleteAccount = async () => {
      setIsDeleting(true);
      setError(null);
      try {
          await deleteAccount();
          onLogout();
          onClose();
      } catch (err: unknown) {
          console.error("Delete account error:", err);
          const message = err instanceof ApiError ? err.message : (err instanceof Error ? err.message : t('settings.delete.genericFallback'));
          setError(`${t('settings.delete.genericPrefix')}${message}`);
          setIsDeleting(false);
      }
  };

  const toggleMultiselect = (questionId: string, value: string, maxSelect?: number) => {
      const current = Array.isArray(tempAnswers[questionId]) ? [...tempAnswers[questionId]] : [];
      if (current.includes(value)) {
          setTempAnswers({ ...tempAnswers, [questionId]: current.filter(v => v !== value) });
      } else {
          if (!maxSelect || current.length < maxSelect) {
              setTempAnswers({ ...tempAnswers, [questionId]: [...current, value] });
          }
      }
  };

  const renderEditInput = (question: OnboardingQuestion) => {
      const currentVal = tempAnswers[question.id];
      if (question.type === 'location') {
          return (
              <div className="space-y-4 mt-3">
                  <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={currentVal || ''} 
                        onChange={(e) => {
                            setTempAnswers({ ...tempAnswers, [question.id]: e.target.value, loc_coordinates: null });
                            if (locationError) setLocationError(false);
                        }}
                        className={`w-full bg-stone-900/50 border border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-200 focus:border-rose-500 outline-none transition-all ${locationError ? 'border-rose-500/50' : ''}`}
                        placeholder={question.placeholder ? t(question.placeholder) : undefined}
                    />
                    <button 
                        onClick={async () => {
                            setVerifyingLocation(true);
                            setLocationError(false);
                            const result = await validateLocationWithMaps(currentVal || '');
                            setVerifyingLocation(false);
                            if (result.formattedAddress) {
                                setTempAnswers({ 
                                    ...tempAnswers, 
                                    [question.id]: result.formattedAddress, 
                                    loc_coordinates: { lat: result.lat, lng: result.lon } 
                                });
                            } else {
                                setLocationError(true);
                                // Reset the input value to the last known valid location from profile
                                setTimeout(() => {
                                    setTempAnswers({ ...tempAnswers, [question.id]: profile.onboardingAnswers?.[question.id] || profile.location || '' });
                                    setLocationError(false);
                                }, 1500);
                            }
                        }}
                        disabled={verifyingLocation || (!!currentVal && !!tempAnswers.loc_coordinates)}
                        className={`px-4 rounded-xl transition-all border shadow-xl active:scale-95 ${
                            !currentVal 
                            ? 'bg-stone-900 border-stone-800 text-stone-500' 
                            : (tempAnswers.loc_coordinates 
                                ? 'bg-emerald-500 text-white border-emerald-400' 
                                : 'bg-rose-500 text-white border-rose-400 animate-pulse')
                        }`}
                    >
                        {verifyingLocation ? <Loader size={18} className="animate-spin" /> : <MapPin size={18} strokeWidth={2.5} />}
                    </button>
                  </div>
                  {locationError && <p className="text-[10px] text-rose-500 font-black uppercase tracking-widest mt-1 ml-1 animate-fade-in">{t('settings.answers.locationNotFound')}</p>}
              </div>
          );
      }
      if (question.type === 'radio' || question.type === 'select') {
          return (
              <div className="flex flex-wrap gap-2 mt-3">
                  {question.options?.map(opt => (
                      <button key={opt.value} onClick={() => setTempAnswers({ ...tempAnswers, [question.id]: opt.value })}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 border ${currentVal === opt.value ? 'bg-rose-500 text-white border-rose-400 shadow-lg shadow-rose-500/20' : 'bg-stone-800/50 text-stone-400 border-stone-700 hover:bg-stone-700 hover:text-stone-200'}`}
                      >
                          {t(opt.label)}
                      </button>
                  ))}
              </div>
          );
      }
      if (question.type === 'multiselect') {
          return (
              <div className="flex flex-wrap gap-2 mt-3">
                  {question.options?.map(opt => {
                      const isSelected = Array.isArray(currentVal) && currentVal.includes(opt.value);
                      return (
                          <button key={opt.value} onClick={() => toggleMultiselect(question.id, opt.value, question.maxSelect)}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 border ${isSelected ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/20' : 'bg-stone-800/50 text-stone-400 border-stone-700 hover:bg-stone-700 hover:text-stone-200'}`}
                          >
                              {opt.label}
                          </button>
                      );
                  })}
              </div>
          );
      }
      if (question.type === 'textarea') {
          return (
              <textarea value={currentVal || ''} onChange={(e) => setTempAnswers({ ...tempAnswers, [question.id]: e.target.value })}
                  className="w-full bg-stone-950/50 border border-stone-800 rounded-2xl px-5 py-4 text-sm text-stone-200 mt-3 focus:border-rose-500 outline-none transition-all resize-none shadow-inner" rows={3} />
          );
      }
      if (question.type === 'switch') {
          const isOn = currentVal === true || currentVal === 'true';
          return (
              <button
                onClick={() => setTempAnswers({ ...tempAnswers, [question.id]: !isOn })}
                className={`w-full flex items-center justify-between p-5 rounded-2xl border transition-all duration-300 mt-3 ${
                  isOn 
                    ? 'bg-rose-500/10 border-rose-500/30' 
                    : 'bg-stone-900/40 border-stone-800'
                }`}
              >
                <span className={`text-xs font-black uppercase tracking-wider ${isOn ? 'text-rose-400' : 'text-stone-500'}`}>
                    {isOn ? t('onboarding.switch.on') : t('onboarding.switch.off')}
                </span>
                <div className={`w-12 h-7 rounded-full p-1 transition-all duration-300 relative ${isOn ? 'bg-rose-500' : 'bg-stone-800'}`}>
                    <div className={`w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300 transform ${isOn ? 'translate-x-5' : 'translate-x-0'}`} />
                </div>
              </button>
          );
      }
      if (question.type === 'range') {
          const isDistance = question.id === 'loc_distance';
          if (isDistance) {
              const val = currentVal !== undefined ? currentVal : (profile.maxDistance || 50);
              const isUnlimited = val === 0;
              return (
                <div className="space-y-6 py-4">
                    <div className="flex justify-between items-center mb-4 px-2">
                        <span className={`text-sm font-black transition-colors ${isUnlimited ? 'text-stone-600' : 'text-white'}`}>
                            {isUnlimited ? t('onboarding.distance.wholeCountry') : t('onboarding.distance.value', { km: val })}
                        </span>
                        <button 
                            onClick={() => setTempAnswers({ ...tempAnswers, [question.id]: isUnlimited ? 50 : 0 })}
                            className={`p-1 rounded-md border transition-all ${isUnlimited ? 'bg-emerald-500 border-emerald-400 text-white' : 'border-stone-700 text-stone-700'}`}
                        >
                            <Check size={12} strokeWidth={4} />
                        </button>
                    </div>
                    <div className="relative h-8 flex items-center px-2">
                        <div className="absolute left-2 right-2 h-1.5 bg-stone-900 rounded-full border border-white/5" />
                        {!isUnlimited && (
                            <div className="absolute h-1.5 bg-rose-500 rounded-full" style={{ left: '8px', width: `calc(${(val / 500) * 100}% - 8px)` }} />
                        )}
                        <input 
                            type="range" 
                            min={1} 
                            max={500} 
                            disabled={isUnlimited}
                            value={isUnlimited ? 500 : val} 
                            onChange={(e) => setTempAnswers({ ...tempAnswers, [question.id]: parseInt(e.target.value) })} 
                            className={`absolute left-0 w-full appearance-none bg-transparent pointer-events-none z-30 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-rose-500 [&::-webkit-slider-thumb]:cursor-pointer ${isUnlimited ? 'opacity-0' : ''}`} 
                        />
                    </div>
                </div>
              );
          }
          const range = currentVal || { min: question.min || 18, max: question.max || 99 };
          return (
            <div className="space-y-6 py-4">
                <div className="flex justify-between items-center mb-4 px-2">
                    <span className="text-sm font-black text-white">{range.min} - {range.max} <span className="text-[10px] text-stone-500 uppercase ml-1">{t('onboarding.age.years')}</span></span>
                </div>
                <div className="relative h-8 flex items-center px-2">
                    <div className="absolute left-2 right-2 h-1.5 bg-stone-900 rounded-full border border-white/5" />
                    <div className="absolute h-1.5 bg-rose-500 rounded-full" style={{ left: `calc(8px + ${((range.min - (question.min || 18)) / ((question.max || 99) - (question.min || 18))) * 100}%)`, right: `calc(8px + ${100 - ((range.max - (question.min || 18)) / ((question.max || 99) - (question.min || 18))) * 100}%)` }} />
                    <input type="range" min={question.min || 18} max={question.max || 99} value={range.min} onChange={(e) => setTempAnswers({ ...tempAnswers, [question.id]: { ...range, min: Math.min(parseInt(e.target.value), range.max - 1) } })} className="absolute left-0 w-full appearance-none bg-transparent pointer-events-none z-30 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-rose-500 [&::-webkit-slider-thumb]:cursor-pointer" />
                    <input type="range" min={question.min || 18} max={question.max || 99} value={range.max} onChange={(e) => setTempAnswers({ ...tempAnswers, [question.id]: { ...range, max: Math.max(parseInt(e.target.value), range.min + 1) } })} className="absolute left-0 w-full appearance-none bg-transparent pointer-events-none z-30 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-rose-500 [&::-webkit-slider-thumb]:cursor-pointer" />
                </div>
            </div>
          );
      }
      return (
          <input type={question.type === 'number' ? 'number' : 'text'} value={currentVal || ''} onChange={(e) => setTempAnswers({ ...tempAnswers, [question.id]: e.target.value })}
              className="w-full bg-stone-900/50 border border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-200 mt-3 focus:border-rose-500 outline-none transition-all focus:ring-1 focus:ring-rose-500/20" placeholder={question.placeholder ? t(question.placeholder) : undefined} />
      );
  };

  const getAnswerLabel = (question: OnboardingQuestion, value: any) => {
    if ((value === undefined || value === null || value === '') || (Array.isArray(value) && value.length === 0)) return null;
    
    if (question.type === 'switch') {
        return (value === true || value === 'true') ? t('settings.answers.yes') : t('settings.answers.no');
    }

    if (question.id === 'loc_distance') {
        return value === 0 ? t('onboarding.distance.wholeCountry') : t('onboarding.distance.value', { km: value });
    }

    if (question.type === 'range' && typeof value === 'object') {
        return `${value.min} - ${value.max} ${t('onboarding.age.years')}`;
    }

    if (question.type === 'multiselect' && Array.isArray(value)) {
      const labels = value.map(val => {
        const lbl = question.options?.find(o => o.value === val)?.label;
        return lbl ? t(lbl) : val;
      });
      return labels.join(', ');
    }
    if (question.options) {
      const lbl = question.options.find(o => o.value === value)?.label;
      return lbl ? t(lbl) : value;
    }
    return value;
  };

  const renderPersonalData = () => (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center gap-4 mb-2">
          <button onClick={handleBack} className="p-2.5 text-stone-400 hover:text-white bg-stone-900 border border-stone-800 rounded-2xl transition-all active:scale-90 shadow-xl"><ArrowLeft size={20} /></button>
          <h2 className="text-xl font-black text-white uppercase tracking-tighter">{t('settings.personal.title')}</h2>
      </div>
      <div className="bg-gradient-to-br from-stone-900 to-stone-950 border border-stone-800/80 rounded-[2rem] p-6 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 bg-rose-500/5 blur-[80px] rounded-full -mr-16 -mt-16 pointer-events-none" />
        <div className="flex items-center gap-5 border-b border-stone-800/50 pb-6 relative z-10">
          <div className="p-3 bg-stone-800 rounded-2xl text-rose-400 shadow-inner"><LucideUser size={22}/></div>
          <div className="flex-1">
            <p className="text-stone-500 text-[10px] uppercase tracking-[0.2em] font-black mb-1">{t('settings.personal.name')}</p>
            <input type="text" value={profile.name || ''} onChange={(e) => onUpdateProfile({ name: e.target.value })} className="bg-transparent text-white font-bold w-full focus:outline-none placeholder:text-stone-700" placeholder={t('settings.personal.namePlaceholder')} />
          </div>
        </div>
        <div className="flex items-center gap-5 border-b border-stone-800/50 pb-6 relative z-10">
          <div className="p-3 bg-stone-800 rounded-2xl text-rose-400 shadow-inner"><Calendar size={22}/></div>
          <div className="flex-1">
            <p className="text-stone-500 text-[10px] uppercase tracking-[0.2em] font-black mb-1">{t('settings.personal.age')}</p>
            <p className="text-stone-300 font-bold text-sm">{profile.age || t('settings.personal.notProvided')}</p>
          </div>
        </div>
        <div className="flex items-center gap-5 border-b border-stone-800/50 pb-6 relative z-10">
          <div className="p-3 bg-stone-800 rounded-2xl text-rose-400 shadow-inner"><MapPin size={22}/></div>
          <div className="flex-1">
            <p className="text-stone-500 text-[10px] uppercase tracking-[0.2em] font-black mb-1">{t('settings.personal.location')}</p>
            <p className="text-stone-300 font-bold text-sm">{profile.location || t('settings.personal.notProvided')}</p>
          </div>
        </div>
        <div className="flex items-center gap-5 relative z-10">
          <div className="p-3 bg-stone-800 rounded-2xl text-rose-400 shadow-inner"><Mail size={22}/></div>
          <div className="flex-1">
            <p className="text-stone-500 text-[10px] uppercase tracking-[0.2em] font-black mb-1">{t('settings.personal.email')}</p>
            <p className="text-stone-300 font-bold text-sm truncate">{user?.email || t('settings.personal.notAvailable')}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderOnboardingAnswers = () => (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex items-center gap-4 mb-4">
        <button onClick={handleBack} className="p-2.5 text-stone-400 hover:text-white bg-stone-900 border border-stone-800 rounded-2xl transition-all active:scale-90 shadow-xl"><ArrowLeft size={20} /></button>
        <h2 className="text-xl font-black text-white uppercase tracking-tighter">{t('settings.answers.title')}</h2>
      </div>
      <div className="space-y-8">
        {ONBOARDING_STEPS.map(section => {
          if (section.id === 'welcome') return null;
          const isEditing = editingSection === section.id;
          return (
            <div key={section.id} className="bg-gradient-to-br from-stone-900 to-stone-950 border border-stone-800/80 rounded-[2.5rem] p-7 shadow-2xl relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-12 bg-emerald-500/5 blur-[80px] rounded-full -mr-16 -mt-16 pointer-events-none group-hover:bg-emerald-500/10 transition-all" />
               <div className="flex justify-between items-center mb-8 relative z-10">
                <div className="flex items-center gap-3">
                    <div className="w-1.5 h-6 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                    <h3 className="text-stone-100 text-xs font-black uppercase tracking-[0.2em]">{t(section.title)}</h3>
                </div>
                {isEditing ? (
                    <div className="flex gap-2">
                        <button onClick={() => saveEditing(section.id)} className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl hover:bg-emerald-500/30 transition-all"><Check size={18} strokeWidth={3}/></button>
                        <button onClick={() => setEditingSection(null)} className="p-2 bg-stone-800 text-stone-400 rounded-xl hover:bg-stone-700 transition-all"><X size={18}/></button>
                    </div>
                ) : (
                    <button onClick={() => startEditing(section.id)} className="p-2.5 bg-stone-800/50 text-stone-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-xl transition-all"><Edit2 size={16}/></button>
                )}
              </div>
              <div className="space-y-8 relative z-10">
                {section.questions.map(q => {
                    const answer = profile.onboardingAnswers?.[q.id];
                    if (isEditing) return <div key={q.id} className="animate-slide-up"><p className="text-stone-400 text-[10px] uppercase font-black tracking-widest mb-1 ml-1">{t(q.text)}</p>{renderEditInput(q)}</div>;
                    const label = getAnswerLabel(q, answer);
                    if (q.id !== 'bio' && !label) return null;
                    return (
                        <div key={q.id} className="group/item transition-all hover:translate-x-1">
                            <p className="text-stone-500 text-[10px] uppercase font-black tracking-widest mb-2 flex items-center gap-2"><span className="w-1 h-1 rounded-full bg-stone-700" />{t(q.text)}</p>
                            <div className={`text-sm font-bold p-4 rounded-2xl border transition-all shadow-inner ${!label ? 'text-stone-600 bg-stone-900/20 border-stone-800 border-dashed' : 'text-stone-200 bg-stone-950/30 border-stone-800/40 group-hover/item:border-emerald-500/20'}`}>
                                {label || t('settings.answers.notAnswered')}
                            </div>
                        </div>
                    );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderDeleteConfirm = () => (
      <div className="space-y-8 animate-fade-in flex flex-col items-center justify-center pt-10">
          <div className="p-6 bg-rose-500/10 rounded-[2.5rem] border border-rose-500/20 mb-4 animate-pulse">
              <AlertTriangle size={48} className="text-rose-500" />
          </div>
          <div className="text-center space-y-4 max-w-xs">
              <h2 className="text-2xl font-black text-white uppercase tracking-tighter">{t('settings.delete.title')}</h2>
              <p className="text-stone-400 text-sm leading-relaxed font-medium">{t('settings.delete.body')}</p>
          </div>
          
          {deleteError && (
              <div className="bg-rose-500/20 border border-rose-500/40 p-4 rounded-2xl text-rose-200 text-xs font-bold leading-relaxed text-center">
                  {deleteError}
              </div>
          )}

          <div className="w-full space-y-4 pt-6">
              <button onClick={handleDeleteAccount} disabled={isDeleting}
                  className="w-full py-5 bg-rose-600 hover:bg-rose-500 text-white rounded-[2rem] font-black uppercase tracking-[0.2em] text-xs transition-all shadow-xl shadow-rose-900/40 flex items-center justify-center gap-3 disabled:opacity-50"
              >
                  {isDeleting ? <Loader className="animate-spin" size={18} /> : <><Trash2 size={18} /> {t('settings.delete.confirm')}</>}
              </button>
              <button onClick={() => setCurrentView('main')} disabled={isDeleting}
                  className="w-full py-5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-[2rem] font-black uppercase tracking-[0.2em] text-xs transition-all"
              >
                  {t('common.cancel')}
              </button>
          </div>
      </div>
  );

  const renderMain = () => (
    <div className="space-y-10 animate-fade-in">
      <div className="space-y-6">
         <h3 className="text-rose-500 text-[10px] uppercase tracking-[0.4em] font-black ml-1 flex items-center gap-2"><Sparkles size={12} className="opacity-50"/> {t('settings.account')}</h3>
         <div className="grid grid-cols-1 gap-4">
             <button onClick={() => setCurrentView('personal')} className="w-full flex items-center justify-between p-5 bg-gradient-to-br from-stone-900 to-stone-950 border border-stone-800 rounded-3xl group hover:border-rose-500/30 transition-all shadow-xl relative overflow-hidden">
                <div className="flex items-center gap-5 relative z-10">
                   <div className="p-3 bg-stone-800 rounded-2xl text-stone-400 group-hover:text-rose-300 group-hover:bg-rose-500/10 transition-all shadow-inner"><LucideUser size={22}/></div>
                   <div className="text-left"><span className="text-white font-black text-sm uppercase tracking-wider block">{t('settings.basicInfo')}</span><span className="text-stone-500 text-[10px] font-bold uppercase tracking-widest">{t('settings.basicInfoDesc')}</span></div>
                </div>
                <div className="w-8 h-8 rounded-xl bg-stone-800 flex items-center justify-center text-stone-600 group-hover:bg-rose-500/20 group-hover:text-rose-300 transition-all relative z-10">›</div>
             </button>
             <button onClick={() => setCurrentView('answers')} className="w-full flex items-center justify-between p-5 bg-gradient-to-br from-stone-900 to-stone-950 border border-stone-800 rounded-3xl group hover:border-emerald-500/30 transition-all shadow-xl relative overflow-hidden">
                <div className="flex items-center gap-5 relative z-10">
                   <div className="p-3 bg-stone-800 rounded-2xl text-stone-400 group-hover:text-emerald-300 group-hover:bg-emerald-500/10 transition-all shadow-inner"><Heart size={22}/></div>
                   <div className="text-left"><span className="text-white font-black text-sm uppercase tracking-wider block">{t('settings.essence')}</span><span className="text-stone-500 text-[10px] font-bold uppercase tracking-widest">{t('settings.essenceDesc')}</span></div>
                </div>
                <div className="w-8 h-8 rounded-xl bg-stone-800 flex items-center justify-center text-stone-600 group-hover:bg-emerald-500/20 group-hover:text-emerald-300 transition-all relative z-10">›</div>
             </button>
         </div>
      </div>

      <div className="space-y-6">
         <h3 className="text-stone-500 text-[10px] uppercase tracking-[0.4em] font-black ml-1 flex items-center gap-2">{t('settings.help')}</h3>
         <a
            href={`mailto:reveal@tutanota.de?subject=Feedback (User ID: ${profile.id})`}
            className="w-full flex items-center justify-between p-5 bg-stone-900/40 border border-stone-800/50 rounded-3xl group hover:bg-stone-900/60 transition-all shadow-lg"
         >            <div className="flex items-center gap-5">
               <div className="p-3 bg-stone-800/80 rounded-2xl text-stone-500 group-hover:text-rose-400 transition-all"><Mail size={22}/></div>
               <div className="text-left">
                  <span className="text-stone-200 font-black text-sm uppercase tracking-wider block">{t('settings.feedback')}</span>
                  <span className="text-stone-600 text-[10px] font-bold uppercase tracking-widest">{t('settings.feedbackDesc')}</span>
               </div>
            </div>
            <div className="w-8 h-8 rounded-xl bg-stone-800/50 flex items-center justify-center text-stone-700 group-hover:text-rose-400 transition-all">›</div>
         </a>
      </div>

      <div className="pt-10 space-y-6">
         <button onClick={() => { onLogout(); onClose(); }} className="w-full py-5 bg-gradient-to-r from-stone-800 to-stone-900 border border-stone-700 text-stone-300 rounded-[2rem] font-black uppercase tracking-[0.2em] text-xs hover:from-rose-900/20 hover:to-rose-950/20 hover:text-rose-300 transition-all shadow-xl flex items-center justify-center gap-4 group"><LogOut size={20} className="group-hover:translate-x-1 transition-transform"/> {t('settings.logout')}</button>
         <button onClick={() => setCurrentView('delete_confirm')} className="w-full py-4 text-stone-700 text-[9px] hover:text-rose-500/60 transition-colors uppercase font-black tracking-[0.4em]">{t('settings.deleteAccount')}</button>
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
    <m.div
      className="fixed inset-0 z-[100] bg-stone-950/95 backdrop-blur-2xl flex flex-col"
      variants={sheetVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <div className="px-2 pt-12 pb-8 flex justify-between items-center border-b border-white/5">
        <div className="flex flex-col">
            <h2 className="text-2xl font-black text-white uppercase tracking-tighter">{t('settings.title')}</h2>
            <p className="text-[10px] text-stone-500 uppercase tracking-[0.3em] font-bold">{t('settings.subtitle')}</p>
        </div>
        <button onClick={() => { onClose(); setCurrentView('main'); setEditingSection(null); }} className="p-3 text-stone-400 hover:text-white bg-stone-800/50 backdrop-blur-xl rounded-2xl border border-white/5 transition-all active:scale-90 shadow-xl"><X size={22} /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-8 custom-scrollbar">
        {currentView === 'main' && renderMain()}
        {currentView === 'personal' && renderPersonalData()}
        {currentView === 'answers' && renderOnboardingAnswers()}
        {currentView === 'delete_confirm' && renderDeleteConfirm()}
      </div>
      <div className="px-2 py-10 text-center"><p className="text-stone-600 text-[9px] font-black uppercase tracking-[0.5em]">{t('settings.footer')}</p></div>
    </m.div>
      )}
    </AnimatePresence>
  );
};