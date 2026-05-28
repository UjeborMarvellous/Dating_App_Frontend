import React from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../i18n';
import { cn } from '../../lib/cn';

const LABELS: Record<SupportedLanguage, string> = { de: 'DE', en: 'EN' };

export interface LanguageChooserProps {
  className?: string;
}

/** Segmented DE/EN switch. Persists via i18next's localStorage detector. */
export const LanguageChooser: React.FC<LanguageChooserProps> = ({ className }) => {
  const { i18n } = useTranslation();
  const current = (i18n.resolvedLanguage || i18n.language || 'de').slice(0, 2) as SupportedLanguage;

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn('inline-flex p-1 bg-stone-950/50 rounded-2xl border border-white/5', className)}
    >
      {SUPPORTED_LANGUAGES.map((lng) => {
        const active = current === lng;
        return (
          <button
            key={lng}
            type="button"
            onClick={() => i18n.changeLanguage(lng)}
            aria-pressed={active}
            className={cn(
              'px-3 py-1.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all',
              active ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-stone-500 hover:text-stone-300',
            )}
          >
            {LABELS[lng]}
          </button>
        );
      })}
    </div>
  );
};
