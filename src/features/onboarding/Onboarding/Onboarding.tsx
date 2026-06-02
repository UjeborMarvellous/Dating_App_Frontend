import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowLeft, Sparkles, MapPin, Heart, Zap, Shield, Compass, BrainCircuit, MessageSquareText, Info } from 'lucide-react';
import { ONBOARDING_STEPS, DEFAULT_ONBOARDING_ANSWERS } from '../../../constants';
import { QuestionInput } from '../QuestionInput/QuestionInput';
import { Tooltip } from '../../../components';

interface OnboardingProps {
  onComplete: (answers: Record<string, any>) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const { t } = useTranslation();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>(DEFAULT_ONBOARDING_ANSWERS);
  const [, setDirection] = useState<'forward' | 'backward'>('forward');
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const currentSection = ONBOARDING_STEPS[currentStepIndex];
  const totalSteps = ONBOARDING_STEPS.length;
  const progress = ((currentStepIndex + 1) / totalSteps) * 100;

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [currentStepIndex]);

  const handleAnswer = (questionId: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleMultiSelect = (questionId: string, value: string, maxSelect?: number) => {
    const currentSelected = (answers[questionId] as string[]) || [];
    let newSelected;

    if (currentSelected.includes(value)) {
      newSelected = currentSelected.filter((item) => item !== value);
    } else {
      if (maxSelect && currentSelected.length >= maxSelect) return;
      newSelected = [...currentSelected, value];
    }

    setAnswers((prev) => ({ ...prev, [questionId]: newSelected }));
  };

  const isSectionComplete = () => {
    return currentSection.questions.every((q) => {
      const ans = answers[q.id];
      if (q.type === 'multiselect') return ans && ans.length > 0;
      if (q.type === 'range') {
        // The distance slider stores a single number (0 = "All of Germany"); age-style ranges store {min, max}.
        if (q.id === 'loc_distance') return typeof ans === 'number';
        return ans && ans.min !== undefined && ans.max !== undefined;
      }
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
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      onComplete(answers);
    }
  };

  const prevStep = () => {
    if (currentStepIndex > 0) {
      setDirection('backward');
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const getSectionIcon = (id: string) => {
    switch (id) {
      case 'welcome':
        return <Sparkles size={24} className="text-rose-400" />;
      case 'identity':
        return <Compass size={24} className="text-emerald-400" />;
      case 'location_pref':
        return <MapPin size={24} className="text-rose-400" />;
      case 'personality':
        return <Zap size={24} className="text-rose-400" />;
      case 'attachment':
        return <Heart size={24} className="text-emerald-400" />;
      case 'values':
        return <Shield size={24} className="text-rose-400" />;
      case 'interests':
        return <BrainCircuit size={24} className="text-emerald-400" />;
      case 'communication':
        return <MessageSquareText size={24} className="text-rose-400" />;
      case 'love_language':
        return <Heart size={24} className="text-rose-400 fill-rose-400/20" />;
      default:
        return <Sparkles size={24} className="text-rose-400" />;
    }
  };

  return (
    <div className="h-full bg-stone-950 flex flex-col items-center px-2 py-6 relative overflow-hidden">
      {/* Scoped content stagger — plays once on mount (component stays mounted across steps).
          The brand logo entrance moved to the opening Splash; onboarding no longer shows a logo. */}
      <style>{`
        @keyframes revealContentIn {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: none; }
        }
        .reveal-stagger-1 {
          animation: revealContentIn 0.7s ease-out both;
          animation-delay: 0.1s;
        }
        .reveal-stagger-2 {
          animation: revealContentIn 0.7s ease-out both;
          animation-delay: 0.22s;
        }
        @media (prefers-reduced-motion: reduce) {
          .reveal-stagger-1,
          .reveal-stagger-2 { animation: none !important; }
        }
      `}</style>

      {/* Ambient Background-Glows */}
      <div className="absolute top-[-10%] right-[-10%] w-[100%] h-[60%] bg-rose-600/5 blur-[120px] pointer-events-none rounded-full" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[80%] h-[40%] bg-emerald-600/5 blur-[100px] pointer-events-none rounded-full" />

      {/* Progress Header */}
      <div className="reveal-stagger-1 w-full max-w-md space-y-6 pt-2 z-10">
        <div className="flex justify-between items-center px-1">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-rose-500 uppercase tracking-[0.3em]">
                {t('onboarding.chapter', { number: currentStepIndex + 1 })}
              </span>
              <div className="w-1 h-1 rounded-full bg-stone-800" />
              <span className="text-[10px] font-black text-stone-500 uppercase tracking-[0.3em]">{Math.round(progress)}%</span>
            </div>
            <h2 className="text-xs font-black text-white uppercase tracking-[0.1em]">{t(currentSection.title)}</h2>
          </div>
        </div>
        <div className="h-1.5 w-full bg-stone-900 rounded-full overflow-hidden border border-white/5 p-0.5">
          <div
            className="h-full bg-gradient-to-r from-rose-500 to-rose-600 transition-all duration-1000 ease-out rounded-full shadow-[0_0_15px_rgba(244,63,94,0.4)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Content Area */}
      <div ref={scrollRef} className="reveal-stagger-2 w-full max-w-md flex-1 min-h-0 flex flex-col pt-10 z-10 overflow-y-auto pb-32 custom-scrollbar">
        <div key={currentSection.id} className="animate-fade-in space-y-10">
          <div className="space-y-4 px-1">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-gradient-to-br from-stone-900 to-stone-950 border border-white/10 rounded-3xl shadow-2xl relative overflow-hidden group">
                <div className="absolute inset-0 bg-rose-500/5 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                {getSectionIcon(currentSection.id)}
              </div>
              <div>
                <h1 className="text-3xl font-black text-white uppercase tracking-tighter leading-tight">{t(currentSection.title)}</h1>
                <p className="text-stone-500 text-xs font-bold uppercase tracking-widest mt-1">{currentSection.description ? t(currentSection.description) : ''}</p>
              </div>
            </div>
          </div>

          {/* loc_city + loc_distance are one logical "where" unit — group them tighter. */}
          <div className={currentSection.id === 'location_pref' ? 'space-y-5' : 'space-y-10'}>
            {currentSection.questions.map((question) => (
              <div key={question.id} className="space-y-5 animate-slide-up">
                <div className="flex items-start gap-3 ml-1">
                  <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500/40 shadow-[0_0_8px_rgba(244,63,94,0.3)]" />
                  <label className="text-sm font-black text-stone-200 tracking-tight leading-snug flex items-center gap-2">
                    {t(question.text)}
                    {question.id === 'loc_city' && (
                      <Tooltip content={t('tooltips.location')}>
                        <Info size={14} className="text-stone-500" />
                      </Tooltip>
                    )}
                    {question.id === 'queer_mode' && (
                      <Tooltip content={t('tooltips.queerMode')}>
                        <Info size={14} className="text-stone-500" />
                      </Tooltip>
                    )}
                  </label>
                </div>
                <div className="px-1">
                  <QuestionInput question={question} answers={answers} onAnswer={handleAnswer} onMultiSelect={handleMultiSelect} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Navigation Footer */}
      <div className="w-full max-w-md fixed bottom-0 px-2 pb-10 pt-4 bg-gradient-to-t from-stone-950 via-stone-950/90 to-transparent z-20 pointer-events-none">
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
            <span>{currentStepIndex === totalSteps - 1 ? t('onboarding.finish') : t('onboarding.next')}</span>
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" strokeWidth={3} />
          </button>
        </div>
      </div>
    </div>
  );
};
