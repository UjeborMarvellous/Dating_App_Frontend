import React from 'react';
import { cn } from '../../lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, leftIcon, className, id, name, ...props }, ref) => {
    const inputId = id || name;
    return (
      <div className="space-y-1.5">
        {label && (
          <div className="flex items-center gap-2 ml-1">
            {leftIcon}
            <label htmlFor={inputId} className="text-[9px] text-stone-500 font-black uppercase tracking-widest">
              {label}
            </label>
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          name={name}
          aria-invalid={error ? true : undefined}
          className={cn(
            'w-full bg-stone-950/50 border rounded-xl px-4 py-3 text-stone-100 placeholder-stone-700 focus:outline-none transition-all text-sm font-medium shadow-inner',
            error ? 'border-rose-500/50' : 'border-stone-800 focus:border-rose-500/50',
            className,
          )}
          {...props}
        />
        {error && <p className="text-rose-300 text-[10px] font-bold tracking-tight ml-1">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';
