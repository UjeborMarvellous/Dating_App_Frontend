import React from 'react';
import { cn } from '../../lib/cn';

export type BadgeTone = 'rose' | 'emerald' | 'amber' | 'stone' | 'indigo';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  rose: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
  emerald: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
  amber: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
  stone: 'bg-stone-500/10 text-stone-300 border-white/5',
  indigo: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
};

export const Badge: React.FC<BadgeProps> = ({ tone = 'stone', className, children, ...props }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[9px] font-black uppercase tracking-widest',
      toneClasses[tone],
      className,
    )}
    {...props}
  >
    {children}
  </span>
);
