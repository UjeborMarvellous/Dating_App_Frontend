import React from 'react';
import { cn } from '../../lib/cn';
import { m, spring } from '../../lib/motion';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({ checked, onChange, label, disabled, className }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-40',
      checked ? 'bg-rose-500' : 'bg-stone-700',
      className,
    )}
  >
    {/* Knob glides with a spring; x targets match the prior translate-x-0.5 / translate-x-5 (2px / 20px). */}
    <m.span
      className="inline-block h-5 w-5 rounded-full bg-white shadow"
      animate={{ x: checked ? 20 : 2 }}
      transition={spring}
    />
  </button>
);
