import React, { useState } from 'react';
import { ONBOARDING_STEPS, DEFAULT_ONBOARDING_ANSWERS } from '../constants';
import { OnboardingSection, OnboardingQuestion } from '../types';
import { ArrowRight, ArrowLeft, Check, Sparkles, MapPin, Loader, ExternalLink, X, LogOut, Heart, Zap, Shield, Compass, BrainCircuit, MessageSquareText } from 'lucide-react';
import { validateLocationWithMaps } from '../services/matchService';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebaseConfig';

interface OnboardingProps {
  onComplete: (answers: Record<string, any>) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>(DEFAULT_ONBOARDING_ANSWERS);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const scrollRef = React.useRef<HTMLDivElement>(null);
  
  // Location Verification State
  const [verifyingLocation, setVerifyingLocation] = useState(false);
  const [verifiedLocation, setVerifiedLocation] = useState<{address: string, link?: string} | null>(null);
  const [locationError, setLocationError] = useState(false);

  const currentSection = ONBOARDING_STEPS[currentStepIndex];
  const totalSteps = ONBOARDING_STEPS.length;
  const progress = ((currentStepIndex + 1) / totalSteps) * 100;

  React.useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
    }
  }, [currentStepIndex]);

  const handleLogout = () => {
      signOut(auth).catch(err => console.error("Error signing out:", err));
  };

  const handleAnswer = (questionId: string, value: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleLocationVerify = async (questionId: string, query: string) => {
      setVerifyingLocation(true);
      setLocationError(false);
      setVerifiedLocation(null);

      let finalQuery = query;

      if (!query || query.trim() === '') {
          try {
              const pos = await new Promise<GeolocationPosition>((res, rej) => {
                  navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 });
              });
              finalQuery = `${pos.coords.latitude}, ${pos.coords.longitude}`;
          } catch (e) {
              console.warn("GPS failed");
          }
      }

      if (!finalQuery || finalQuery.trim() === '') {
          setVerifyingLocation(false);
          return;
      }

      const result = await validateLocationWithMaps(finalQuery);
      setVerifyingLocation(false);
      
      if (result.formattedAddress) {
          setVerifiedLocation({ address: result.formattedAddress, link: result.mapLink });
          handleAnswer(questionId, result.formattedAddress);
          if (result.lat && result.lon) {
              handleAnswer('loc_coordinates', { lat: result.lat, lng: result.lon });
          }
      } else {
          setLocationError(true);
          handleAnswer('loc_coordinates', null);
      }
  };

  const handleMultiSelect = (questionId: string, value: string, maxSelect?: number) => {
    const currentSelected = (answers[questionId] as string[]) || [];
    let newSelected;
    
    if (currentSelected.includes(value)) {
      newSelected = currentSelected.filter(item => item !== value);
    } else {
      if (maxSelect && currentSelected.length >= maxSelect) return;
      newSelected = [...currentSelected, value];
    }
    
    setAnswers(prev => ({ ...prev, [questionId]: newSelected }));
  };

  const isSectionComplete = () => {
    return currentSection.questions.every(q => {
      const ans = answers[q.id];
      if (q.type === 'multiselect') return ans && ans.length > 0;
      if (q.type === 'range') return ans && ans.min !== undefined && ans.max !== undefined;
      if (q.type === 'number' && ans !== undefined) {
         const num = parseInt(ans);
         if (isNaN(num)) return false;
         if (q.min !== undefined && num < q.min) return false;
         if (q.max !== undefined && num > q.max) return false;
         return true;
      }
      if (q.type === 'location') return ans && ans !== '' && answers['loc_coordinates'] !== undefined && answers['loc_coordinates'] !== null;
      return ans !== undefined && ans !== '';
    });
  };

  const nextStep = () => {
    if (currentStepIndex < totalSteps - 1) {
      setDirection('forward');
      setCurrentStepIndex(prev => prev + 1);
    } else {
      onComplete(answers);
    }
  };

  const prevStep = () => {
    if (currentStepIndex > 0) {
      setDirection('backward');
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const getSectionIcon = (id: string) => {
      switch(id) {
          case 'welcome': return <Sparkles size={24} className="text-rose-400" />;
          case 'identity': return <Compass size={24} className="text-emerald-400" />;
          case 'location_pref': return <MapPin size={24} className="text-rose-400" />;
          case 'personality': return <Zap size={24} className="text-rose-400" />;
          case 'attachment': return <Heart size={24} className="text-emerald-400" />;
          case 'values': return <Shield size={24} className="text-rose-400" />;
          case 'interests': return <BrainCircuit size={24} className="text-emerald-400" />;
          case 'communication': return <MessageSquareText size={24} className="text-rose-400" />;
          case 'love_language': return <Heart size={24} className="text-rose-400 fill-rose-400/20" />;
          default: return <Sparkles size={24} className="text-rose-400" />;
      }
  };

  const renderQuestionInput = (question: OnboardingQuestion) => {
    const baseInputStyles = "w-full bg-stone-900/50 border border-stone-800 rounded-2xl px-5 py-4 text-stone-100 placeholder-stone-700 focus:outline-none focus:border-rose-500/50 focus:ring-4 focus:ring-rose-500/5 transition-all text-sm font-medium shadow-inner";
    const baseButtonStyles = "w-full text-left px-5 py-4 rounded-2xl border transition-all duration-300 flex items-center justify-between group shadow-xl active:scale-[0.98]";

    switch (question.type) {
      case 'text':
        return (
          <input
            type="text"
            value={answers[question.id] || ''}
            onChange={(e) => handleAnswer(question.id, e.target.value)}
            placeholder={question.placeholder}
            className={baseInputStyles}
          />
        );
      case 'location':
          return (
              <div className="space-y-4">
                  <div className="flex gap-3">
                    <input
                        type="text"
                        value={answers[question.id] || ''}
                        onChange={(e) => {
                            handleAnswer(question.id, e.target.value);
                            handleAnswer('loc_coordinates', null);
                            if (verifiedLocation) setVerifiedLocation(null); 
                            if (locationError) setLocationError(false);
                        }}
                        placeholder={question.placeholder}
                        className={`${baseInputStyles} flex-1 ${locationError ? 'border-rose-500/50' : ''}`}
                    />
                    <button 
                        onClick={() => handleLocationVerify(question.id, answers[question.id])}
                        disabled={verifyingLocation}
                        className={`px-5 rounded-2xl border transition-all flex items-center gap-2 shadow-xl active:scale-95 ${
                            !answers[question.id] 
                            ? 'bg-stone-900 border-stone-800 text-stone-500 hover:text-stone-300' 
                            : (answers['loc_coordinates'] 
                                ? 'bg-emerald-500 text-white border-emerald-400 shadow-emerald-500/20' 
                                : 'bg-rose-500 text-white border-rose-400 shadow-rose-500/20 hover:bg-rose-400')
                        }`}
                    >
                        {verifyingLocation ? <Loader size={20} className="animate-spin"/> : <MapPin size={20} strokeWidth={2.5} />}
                    </button>
                  </div>
                  {verifiedLocation && (
                      <div className="text-[10px] text-emerald-400 font-black uppercase tracking-widest flex items-center gap-3 bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/20 animate-fade-in shadow-inner">
                          <Check size={14} strokeWidth={3} />
                          <span className="flex-1 leading-relaxed">Bestätigt: {verifiedLocation.address}</span>
                      </div>
                  )}
                  {locationError && (
                      <div className="text-[10px] text-rose-400 font-black uppercase tracking-widest flex items-center gap-3 bg-rose-500/5 p-4 rounded-2xl border border-rose-500/20 animate-shake shadow-inner">
                          <X size={14} strokeWidth={3} />
                          <span>Ort nicht gefunden. Bitte präziser eingeben.</span>
                      </div>
                  )}
              </div>
          );
      case 'number':
        return (
          <div className="relative">
              <input
                type="number"
                min={question.min}
                max={question.max}
                value={answers[question.id] || ''}
                onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') { handleAnswer(question.id, val); return; }
                    const num = parseInt(val);
                    if (question.max && num > question.max) return;
                    handleAnswer(question.id, val);
                }}
                placeholder={question.placeholder}
                className={baseInputStyles}
              />
              {answers[question.id] && question.min !== undefined && parseInt(answers[question.id]) < question.min && (
                  <p className="text-rose-400 text-[10px] font-black uppercase tracking-widest mt-3 ml-1 animate-pulse">Min. {question.min} Jahre</p>
              )}
          </div>
        );
      case 'textarea':
        return (
          <textarea
            value={answers[question.id] || ''}
            onChange={(e) => handleAnswer(question.id, e.target.value)}
            placeholder={question.placeholder}
            rows={5}
            className={`${baseInputStyles} resize-none leading-relaxed`}
          />
        );
      case 'select':
      case 'radio':
        return (
          <div className="space-y-3">
            {question.options?.map(option => (
              <button
                key={option.value}
                onClick={() => handleAnswer(question.id, option.value)}
                className={`${baseButtonStyles} ${
                  answers[question.id] === option.value
                    ? 'bg-gradient-to-r from-rose-600/20 to-rose-900/20 border-rose-500/40 text-white ring-1 ring-rose-500/20 shadow-[0_0_20px_rgba(244,63,94,0.1)]'
                    : 'bg-stone-900/40 border-stone-800 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                }`}
              >
                <span className="text-xs font-bold tracking-tight">{option.label}</span>
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${answers[question.id] === option.value ? 'bg-rose-500 text-white shadow-lg' : 'bg-stone-800 text-stone-600'}`}>
                    {answers[question.id] === option.value ? <Check size={14} strokeWidth={4} /> : <div className="w-1.5 h-1.5 rounded-full bg-stone-700" />}
                </div>
              </button>
            ))}
          </div>
        );
      case 'multiselect':
        const currentSelected = (answers[question.id] as string[]) || [];
        return (
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2 ml-1">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                <p className="text-[10px] text-stone-500 font-black uppercase tracking-widest">
                    {question.maxSelect ? `Max. ${question.maxSelect} wählen` : 'Mehrfachauswahl'}
                </p>
            </div>
            <div className="grid grid-cols-1 gap-3">
                {question.options?.map(option => {
                const isSelected = currentSelected.includes(option.value);
                return (
                    <button
                        key={option.value}
                        onClick={() => handleMultiSelect(question.id, option.value, question.maxSelect)}
                        className={`${baseButtonStyles} ${
                        isSelected
                            ? 'bg-gradient-to-r from-emerald-600/20 to-emerald-900/20 border-emerald-500/40 text-white ring-1 ring-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.1)]'
                            : 'bg-stone-900/40 border-stone-800 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                        }`}
                    >
                        <span className="text-xs font-bold tracking-tight">{option.label}</span>
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${isSelected ? 'bg-emerald-500 text-white shadow-lg' : 'bg-stone-800 text-stone-600'}`}>
                            {isSelected ? <Check size={14} strokeWidth={4} /> : <div className="w-1.5 h-1.5 rounded-full bg-stone-700" />}
                        </div>
                    </button>
                );
                })}
            </div>
          </div>
        );
      case 'switch':
        const isOn = answers[question.id] === true || answers[question.id] === 'true';
        return (
          <button
            onClick={() => handleAnswer(question.id, !isOn)}
            className={`w-full flex items-center justify-between p-6 rounded-3xl border transition-all duration-500 group ${
              isOn 
                ? 'bg-gradient-to-br from-rose-500/10 to-rose-900/5 border-rose-500/30 shadow-[0_0_30px_rgba(244,63,94,0.05)]' 
                : 'bg-stone-900/40 border-stone-800/50 hover:border-stone-700'
            }`}
          >
            <div className="flex flex-col items-start gap-1">
                <span className={`text-sm font-black uppercase tracking-wider transition-colors ${isOn ? 'text-rose-400' : 'text-stone-400'}`}>
                    {isOn ? 'Aktiviert' : 'Deaktiviert'}
                </span>
                <p className="text-[10px] text-stone-500 font-bold uppercase tracking-widest leading-tight">
                    {isOn ? 'Du bist für alle sichtbar' : 'Nur klassische Suche'}
                </p>
            </div>
            <div className={`w-14 h-8 rounded-full p-1 transition-all duration-500 relative ${isOn ? 'bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.4)]' : 'bg-stone-800'}`}>
                <div className={`w-6 h-6 bg-white rounded-full shadow-lg transition-all duration-500 transform ${isOn ? 'translate-x-6 scale-110' : 'translate-x-0'}`} />
            </div>
          </button>
        );
      case 'range':
        const isDistance = question.id === 'loc_distance';
        const range = answers[question.id] || (isDistance ? 50 : { min: question.min || 18, max: question.max || 99 });
        
        if (isDistance) {
            const isUnlimited = range === 0;
            return (
                <div className="space-y-8 px-2 py-4">
                    <div className="flex justify-between items-center mb-2">
                        <div className="flex flex-col">
                            <span className="text-[10px] text-stone-500 font-black uppercase tracking-widest">Entfernung</span>
                            <span className={`text-2xl font-black transition-colors ${isUnlimited ? 'text-stone-600' : 'text-white'}`}>
                                {isUnlimited ? 'Unbegrenzt' : `${range} km`}
                            </span>
                        </div>
                        <button 
                            onClick={() => handleAnswer(question.id, isUnlimited ? 50 : 0)}
                            className={`px-5 py-3 rounded-2xl border transition-all flex items-center gap-3 active:scale-95 ${
                                isUnlimited 
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.1)]' 
                                : 'bg-stone-900 border-stone-800 text-stone-500'
                            }`}
                        >
                            <div className={`w-4 h-4 rounded-md border-2 flex items-center justify-center transition-all ${isUnlimited ? 'bg-emerald-500 border-emerald-400' : 'border-stone-700'}`}>
                                {isUnlimited && <Check size={12} className="text-white" strokeWidth={4} />}
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest">Ganz Deutschland</span>
                        </button>
                    </div>

                    <div className="relative h-12 flex items-center">
                        <div className="absolute w-full h-2 bg-stone-900 rounded-full border border-white/5" />
                        {!isUnlimited && (
                            <div 
                                className="absolute h-2 bg-gradient-to-r from-rose-500 to-rose-600 rounded-full shadow-[0_0_15px_rgba(244,63,94,0.3)]"
                                style={{ width: `${(range / 500) * 100}%` }}
                            />
                        )}
                        <input 
                            type="range"
                            min={1}
                            max={500}
                            disabled={isUnlimited}
                            value={isUnlimited ? 500 : range}
                            onChange={(e) => handleAnswer(question.id, parseInt(e.target.value))}
                            className={`absolute w-full appearance-none bg-transparent pointer-events-none z-30 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:h-7 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-rose-500 [&::-webkit-slider-thumb]:shadow-xl [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:active:scale-125 [&::-webkit-slider-thumb]:transition-transform ${isUnlimited ? 'opacity-20 pointer-events-none' : ''}`}
                        />
                    </div>
                </div>
            );
        }

        // --- Standard Dual Range (Age) ---
        return (
          <div className="space-y-8 px-2 py-4">
              <div className="flex justify-between items-end mb-2">
                  <div className="flex flex-col">
                      <span className="text-[10px] text-stone-500 font-black uppercase tracking-widest">Von</span>
                      <span className="text-2xl font-black text-white">{range.min} <span className="text-xs text-stone-600">Jahre</span></span>
                  </div>
                  <div className="w-12 h-[2px] bg-stone-800 mb-3 mx-4" />
                  <div className="flex flex-col items-end">
                      <span className="text-[10px] text-stone-500 font-black uppercase tracking-widest">Bis</span>
                      <span className="text-2xl font-black text-white">{range.max} <span className="text-xs text-stone-600">Jahre</span></span>
                  </div>
              </div>
              
              <div className="relative h-12 flex items-center">
                  {/* Track Background */}
                  <div className="absolute w-full h-2 bg-stone-900 rounded-full border border-white/5" />
                  
                  {/* Active Track */}
                  <div 
                      className="absolute h-2 bg-gradient-to-r from-rose-500 to-rose-600 rounded-full shadow-[0_0_15px_rgba(244,63,94,0.3)]"
                      style={{ 
                          left: `${((range.min - (question.min || 18)) / ((question.max || 99) - (question.min || 18))) * 100}%`,
                          right: `${100 - ((range.max - (question.min || 18)) / ((question.max || 99) - (question.min || 18))) * 100}%`
                      }}
                  />
                  
                  {/* Min Handle */}
                  <input 
                      type="range"
                      min={question.min || 18}
                      max={question.max || 99}
                      value={range.min}
                      onChange={(e) => {
                          const val = parseInt(e.target.value);
                          handleAnswer(question.id, { ...range, min: Math.min(val, range.max - 1) });
                      }}
                      className="absolute w-full appearance-none bg-transparent pointer-events-none z-30 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:h-7 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-rose-500 [&::-webkit-slider-thumb]:shadow-xl [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:active:scale-125 [&::-webkit-slider-thumb]:transition-transform"
                  />
                  
                  {/* Max Handle */}
                  <input 
                      type="range"
                      min={question.min || 18}
                      max={question.max || 99}
                      value={range.max}
                      onChange={(e) => {
                          const val = parseInt(e.target.value);
                          handleAnswer(question.id, { ...range, max: Math.max(val, range.min + 1) });
                      }}
                      className="absolute w-full appearance-none bg-transparent pointer-events-none z-30 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:h-7 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-rose-500 [&::-webkit-slider-thumb]:shadow-xl [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:active:scale-125 [&::-webkit-slider-thumb]:transition-transform"
                  />
              </div>
              
              <p className="text-[9px] text-stone-600 font-bold uppercase tracking-widest text-center mt-2">
                  Zieh an den Reglern, um dein Wunschalter einzustellen
              </p>
          </div>
        );
    }
  };

  return (
    <div className="h-full bg-stone-950 flex flex-col items-center p-6 relative overflow-hidden">
        {/* Ambient Background-Glows */}
        <div className="absolute top-[-10%] right-[-10%] w-[100%] h-[60%] bg-rose-600/5 blur-[120px] pointer-events-none rounded-full" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[80%] h-[40%] bg-emerald-600/5 blur-[100px] pointer-events-none rounded-full" />
        
        {/* Progress Header - Premium Look */}
        <div className="w-full max-w-md space-y-6 pt-6 z-10">
            <div className="flex justify-between items-center px-1">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-rose-500 uppercase tracking-[0.3em]">Kapitel {currentStepIndex + 1}</span>
                        <div className="w-1 h-1 rounded-full bg-stone-800" />
                        <span className="text-[10px] font-black text-stone-500 uppercase tracking-[0.3em]">{Math.round(progress)}%</span>
                    </div>
                    <h2 className="text-xs font-black text-white uppercase tracking-[0.1em]">{currentSection.title}</h2>
                </div>
                <button 
                    onClick={handleLogout} 
                    className="p-3 bg-stone-900 border border-white/5 text-stone-500 hover:text-rose-400 rounded-2xl transition-all active:scale-90 shadow-xl"
                >
                    <LogOut size={18} />
                </button>
            </div>
            <div className="h-1.5 w-full bg-stone-900 rounded-full overflow-hidden border border-white/5 p-0.5">
                <div 
                    className="h-full bg-gradient-to-r from-rose-500 to-rose-600 transition-all duration-1000 ease-out rounded-full shadow-[0_0_15px_rgba(244,63,94,0.4)]"
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>

        {/* Content Area */}
        <div ref={scrollRef} className="w-full max-w-md flex-1 min-h-0 flex flex-col pt-10 z-10 overflow-y-auto pb-32 custom-scrollbar">
            <div key={currentSection.id} className="animate-fade-in space-y-10">
                <div className="space-y-4 px-1">
                    <div className="flex items-center gap-4">
                        <div className="p-4 bg-gradient-to-br from-stone-900 to-stone-950 border border-white/10 rounded-3xl shadow-2xl relative overflow-hidden group">
                            <div className="absolute inset-0 bg-rose-500/5 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                            {getSectionIcon(currentSection.id)}
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-white uppercase tracking-tighter leading-tight">{currentSection.title}</h1>
                            <p className="text-stone-500 text-xs font-bold uppercase tracking-widest mt-1">{currentSection.description}</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-10">
                    {currentSection.questions.map(question => (
                        <div key={question.id} className="space-y-5 animate-slide-up">
                            <div className="flex items-start gap-3 ml-1">
                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500/40 shadow-[0_0_8px_rgba(244,63,94,0.3)]" />
                                <label className="text-sm font-black text-stone-200 tracking-tight leading-snug">
                                    {question.text}
                                </label>
                            </div>
                            <div className="px-1">
                                {renderQuestionInput(question)}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>

        {/* Floating Navigation Footer */}
        <div className="w-full max-w-md fixed bottom-0 px-6 pb-10 pt-4 bg-gradient-to-t from-stone-950 via-stone-950/90 to-transparent z-20 pointer-events-none">
            <div className="flex gap-4 pointer-events-auto">
                {currentStepIndex > 0 && (
                    <button 
                        onClick={prevStep}
                        className="p-5 rounded-[2rem] bg-stone-900 border border-white/10 text-stone-400 hover:text-white transition-all active:scale-90 shadow-2xl backdrop-blur-xl"
                    >
                        <ArrowLeft size={24} strokeWidth={2.5} />
                    </button>
                )}
                <button
                    onClick={nextStep}
                    disabled={!isSectionComplete()}
                    className={`flex-1 py-5 rounded-[2rem] font-black uppercase tracking-[0.3em] text-xs flex items-center justify-center gap-3 transition-all shadow-2xl active:scale-95 disabled:opacity-30 disabled:grayscale group ${
                        isSectionComplete()
                            ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white border-rose-400 shadow-rose-500/20'
                            : 'bg-stone-900 text-stone-600 border-white/5 cursor-not-allowed'
                    }`}
                >
                    <span>{currentStepIndex === totalSteps - 1 ? 'Reise beginnen' : 'Nächster Schritt'}</span>
                    <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" strokeWidth={3} />
                </button>
            </div>
        </div>
    </div>
  );
};