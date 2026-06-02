import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, MapPin, X } from 'lucide-react';
import { OnboardingQuestion } from '../../../types';
import { validateLocationWithMaps } from '../../../services/matchService';
import { Spinner } from '../../../components';
import { WheelPicker } from '../WheelPicker/WheelPicker';

// Non-uniform distance steps — fine granularity near the user, coarser far out. 0 ("All of
// Germany") is handled separately via the toggle, so it is intentionally absent here.
const DISTANCE_STEPS = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500];

interface QuestionInputProps {
  question: OnboardingQuestion;
  answers: Record<string, any>;
  onAnswer: (questionId: string, value: any) => void;
  onMultiSelect: (questionId: string, value: string, maxSelect?: number) => void;
}

const baseInputStyles =
  'w-full bg-stone-900/50 border border-stone-800 rounded-2xl px-5 py-4 text-stone-100 placeholder-stone-700 focus:outline-none focus:border-rose-500/50 focus:ring-4 focus:ring-rose-500/5 transition-all text-sm font-medium shadow-inner';
const baseButtonStyles =
  'w-full text-left px-5 py-4 rounded-2xl border transition-all duration-300 flex items-center justify-between group shadow-xl active:scale-[0.98]';

export const QuestionInput: React.FC<QuestionInputProps> = ({ question, answers, onAnswer, onMultiSelect }) => {
  const { t } = useTranslation();

  const [verifyingLocation, setVerifyingLocation] = useState(false);
  const [verifiedLocation, setVerifiedLocation] = useState<{ address: string; link?: string } | null>(null);
  const [locationError, setLocationError] = useState(false);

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
        console.warn('GPS failed');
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
      onAnswer(questionId, result.formattedAddress);
      if (result.lat && result.lon) {
        onAnswer('loc_coordinates', { lat: result.lat, lng: result.lon });
      }
    } else {
      setLocationError(true);
      onAnswer('loc_coordinates', null);
    }
  };

  switch (question.type) {
    case 'text':
      return (
        <input
          type="text"
          value={answers[question.id] || ''}
          onChange={(e) => onAnswer(question.id, e.target.value)}
          placeholder={question.placeholder ? t(question.placeholder) : undefined}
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
                onAnswer(question.id, e.target.value);
                onAnswer('loc_coordinates', null);
                if (verifiedLocation) setVerifiedLocation(null);
                if (locationError) setLocationError(false);
              }}
              placeholder={question.placeholder ? t(question.placeholder) : undefined}
              className={`${baseInputStyles} flex-1 ${locationError ? 'border-rose-500/50' : ''}`}
            />
            <button
              onClick={() => handleLocationVerify(question.id, answers[question.id])}
              disabled={verifyingLocation}
              className={`px-5 rounded-2xl border transition-all flex items-center gap-2 shadow-xl active:scale-95 ${
                !answers[question.id]
                  ? 'bg-stone-900 border-stone-800 text-stone-500 hover:text-stone-300'
                  : answers['loc_coordinates']
                    ? 'bg-emerald-500 text-white border-emerald-400 shadow-emerald-500/20'
                    : 'bg-rose-500 text-white border-rose-400 shadow-rose-500/20 hover:bg-rose-400'
              }`}
            >
              {verifyingLocation ? <Spinner size={20} /> : <MapPin size={20} strokeWidth={2.5} />}
            </button>
          </div>
          {verifiedLocation && (
            <div className="text-[10px] text-emerald-400 font-black uppercase tracking-widest flex items-center gap-3 bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/20 animate-fade-in shadow-inner">
              <Check size={14} strokeWidth={3} />
              <span className="flex-1 leading-relaxed">{t('onboarding.location.confirmed', { address: verifiedLocation.address })}</span>
            </div>
          )}
          {locationError && (
            <div className="text-[10px] text-rose-400 font-black uppercase tracking-widest flex items-center gap-3 bg-rose-500/5 p-4 rounded-2xl border border-rose-500/20 animate-shake shadow-inner">
              <X size={14} strokeWidth={3} />
              <span>{t('onboarding.location.notFound')}</span>
            </div>
          )}
        </div>
      );
    case 'number': {
      const min = question.min ?? 18;
      const max = question.max ?? 99;
      // A5/A6: age commits from a scroll-snap wheel (no free-text typos). The wheel only
      // commits once the user scrolls or taps, so an untouched answer stays empty and Next
      // remains disabled — preserving the "must actively choose" contract of the old <select>.
      if (question.id === 'age') {
        const current = answers[question.id] ? parseInt(answers[question.id]) : undefined;
        return (
          <WheelPicker
            min={min}
            max={max}
            value={current ?? 25}
            onChange={(v) => onAnswer(question.id, String(v))}
            suffix={t('onboarding.age.years')}
            ariaLabel={t(question.text)}
          />
        );
      }
      return (
        <div className="relative">
          <input
            type="number"
            min={question.min}
            max={question.max}
            value={answers[question.id] || ''}
            onChange={(e) => {
              const val = e.target.value;
              if (val === '') {
                onAnswer(question.id, val);
                return;
              }
              const num = parseInt(val);
              if (question.max && num > question.max) return;
              onAnswer(question.id, val);
            }}
            placeholder={question.placeholder ? t(question.placeholder) : undefined}
            className={baseInputStyles}
          />
          {answers[question.id] && question.min !== undefined && parseInt(answers[question.id]) < question.min && (
            <p className="text-rose-400 text-[10px] font-black uppercase tracking-widest mt-3 ml-1 animate-pulse">
              {t('onboarding.number.minAge', { min: question.min })}
            </p>
          )}
        </div>
      );
    }
    case 'textarea':
      return (
        <textarea
          value={answers[question.id] || ''}
          onChange={(e) => onAnswer(question.id, e.target.value)}
          placeholder={question.placeholder ? t(question.placeholder) : undefined}
          rows={5}
          className={`${baseInputStyles} resize-none leading-relaxed`}
        />
      );
    case 'select':
    case 'radio':
      return (
        <div className="space-y-3">
          {question.options?.map((option) => (
            <button
              key={option.value}
              onClick={() => onAnswer(question.id, option.value)}
              className={`${baseButtonStyles} ${
                answers[question.id] === option.value
                  ? 'bg-gradient-to-r from-rose-600/20 to-rose-900/20 border-rose-500/40 text-white ring-1 ring-rose-500/20 shadow-[0_0_20px_rgba(244,63,94,0.1)]'
                  : 'bg-stone-900/40 border-stone-800 text-stone-400 hover:border-stone-700 hover:text-stone-200'
              }`}
            >
              <span className="text-xs font-bold tracking-tight">{t(option.label)}</span>
              <div
                className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${answers[question.id] === option.value ? 'bg-rose-500 text-white shadow-lg' : 'bg-stone-800 text-stone-600'}`}
              >
                {answers[question.id] === option.value ? (
                  <Check size={14} strokeWidth={4} />
                ) : (
                  <div className="w-1.5 h-1.5 rounded-full bg-stone-700" />
                )}
              </div>
            </button>
          ))}
        </div>
      );
    case 'multiselect': {
      const currentSelected = (answers[question.id] as string[]) || [];
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-2 ml-1">
            <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            <p className="text-[10px] text-stone-500 font-black uppercase tracking-widest">
              {question.maxSelect ? t('onboarding.maxSelect', { count: question.maxSelect }) : t('onboarding.multiSelectHint')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {question.options?.map((option) => {
              const isSelected = currentSelected.includes(option.value);
              return (
                <button
                  key={option.value}
                  onClick={() => onMultiSelect(question.id, option.value, question.maxSelect)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold tracking-tight transition-all active:scale-95 ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
                      : 'bg-stone-900/40 border-stone-800 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                  }`}
                >
                  {isSelected && <Check size={12} strokeWidth={4} className="shrink-0 text-emerald-400" />}
                  <span>{t(option.label)}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    case 'switch': {
      const isOn = answers[question.id] === true || answers[question.id] === 'true';
      return (
        <button
          onClick={() => onAnswer(question.id, !isOn)}
          className={`w-full flex items-center justify-between p-6 rounded-3xl border transition-all duration-500 group ${
            isOn
              ? 'bg-gradient-to-br from-rose-500/10 to-rose-900/5 border-rose-500/30 shadow-[0_0_30px_rgba(244,63,94,0.05)]'
              : 'bg-stone-900/40 border-stone-800/50 hover:border-stone-700'
          }`}
        >
          <div className="flex flex-col items-start gap-1">
            <span className={`text-sm font-black uppercase tracking-wider transition-colors ${isOn ? 'text-rose-400' : 'text-stone-400'}`}>
              {isOn ? t('onboarding.switch.on') : t('onboarding.switch.off')}
            </span>
            <p className="text-[10px] text-stone-500 font-bold uppercase tracking-widest leading-tight">
              {isOn ? t('onboarding.switch.onDesc') : t('onboarding.switch.offDesc')}
            </p>
          </div>
          <div
            className={`w-14 h-8 rounded-full p-1 transition-all duration-500 relative ${isOn ? 'bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.4)]' : 'bg-stone-800'}`}
          >
            <div
              className={`w-6 h-6 bg-white rounded-full shadow-lg transition-all duration-500 transform ${isOn ? 'translate-x-6 scale-110' : 'translate-x-0'}`}
            />
          </div>
        </button>
      );
    }
    case 'range': {
      const isDistance = question.id === 'loc_distance';
      // `??` not `||`: loc_distance stores 0 for "All of Germany", and 0 is falsy — `||` would
      // spuriously fall back to 50 and the toggle would never read as selected.
      const range = answers[question.id] ?? (isDistance ? 50 : { min: question.min || 18, max: question.max || 99 });

      if (isDistance) {
        const isUnlimited = range === 0;
        return (
          <div className="space-y-6 px-2 py-4">
            <div className="flex justify-between items-center">
              <div className="flex flex-col">
                <span className="text-[10px] text-stone-500 font-black uppercase tracking-widest">{t('onboarding.distance.label')}</span>
                <span className={`text-2xl font-black transition-colors ${isUnlimited ? 'text-stone-600' : 'text-white'}`}>
                  {isUnlimited ? t('onboarding.distance.unlimited') : t('onboarding.distance.value', { km: range })}
                </span>
              </div>
              <button
                onClick={() => onAnswer(question.id, isUnlimited ? 50 : 0)}
                className={`px-5 py-3 rounded-2xl border transition-all flex items-center gap-3 active:scale-95 ${
                  isUnlimited
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.1)]'
                    : 'bg-stone-900 border-stone-800 text-stone-500'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-md border-2 flex items-center justify-center transition-all ${isUnlimited ? 'bg-emerald-500 border-emerald-400' : 'border-stone-700'}`}
                >
                  {isUnlimited && <Check size={12} className="text-white" strokeWidth={4} />}
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest">{t('onboarding.distance.wholeCountry')}</span>
              </button>
            </div>

            {isUnlimited ? (
              <div className="flex items-center justify-center rounded-2xl border border-stone-800/60 bg-stone-900/30 py-10">
                <span className="text-sm font-black uppercase tracking-widest text-stone-600">{t('onboarding.distance.unlimited')}</span>
              </div>
            ) : (
              <WheelPicker
                items={DISTANCE_STEPS}
                value={typeof range === 'number' ? range : 50}
                onChange={(v) => onAnswer(question.id, v)}
                suffix="km"
                ariaLabel={t(question.text)}
              />
            )}
          </div>
        );
      }

      // Age-style range: two wheels with a hard min < max invariant. Each wheel keeps the full
      // 18–99 bounds; the parent clamps on commit, and the wheel snaps back when it overshoots.
      const ageMin = question.min || 18;
      const ageMax = question.max || 99;
      return (
        <div className="space-y-6 px-2 py-4">
          <div className="flex justify-between items-end">
            <div className="flex flex-col">
              <span className="text-[10px] text-stone-500 font-black uppercase tracking-widest">{t('onboarding.age.from')}</span>
              <span className="text-2xl font-black text-white">
                {range.min} <span className="text-xs text-stone-600">{t('onboarding.age.years')}</span>
              </span>
            </div>
            <div className="w-12 h-[2px] bg-stone-800 mb-3 mx-4" />
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-stone-500 font-black uppercase tracking-widest">{t('onboarding.age.to')}</span>
              <span className="text-2xl font-black text-white">
                {range.max} <span className="text-xs text-stone-600">{t('onboarding.age.years')}</span>
              </span>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <WheelPicker
                min={ageMin}
                max={ageMax}
                value={range.min}
                onChange={(v) => onAnswer(question.id, { ...range, min: Math.min(v, range.max - 1) })}
                ariaLabel={t('onboarding.age.from')}
              />
            </div>
            <div className="flex-1">
              <WheelPicker
                min={ageMin}
                max={ageMax}
                value={range.max}
                onChange={(v) => onAnswer(question.id, { ...range, max: Math.max(v, range.min + 1) })}
                ariaLabel={t('onboarding.age.to')}
              />
            </div>
          </div>

          <p className="text-[9px] text-stone-600 font-bold uppercase tracking-widest text-center">{t('onboarding.age.hint')}</p>
        </div>
      );
    }
    default:
      return null;
  }
};
