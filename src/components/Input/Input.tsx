import React from 'react';
import { cn } from '../../lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  /** Rendered inside the field on the right (e.g. a password show/hide toggle). */
  rightAdornment?: React.ReactNode;
  /** 'box' (default) is the glass-boxed field used app-wide; 'underline' is the
   *  clean label-over-line field used on the rebranded auth screen. */
  variant?: 'box' | 'underline';
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, leftIcon, rightAdornment, variant = 'box', className, id, name, ...props }, ref) => {
    const inputId = id || name;

    if (variant === 'underline') {
      return (
        <div className="space-y-2">
          {label && (
            <label htmlFor={inputId} className="block text-xs font-semibold text-stone-400 tracking-wide">
              {label}
            </label>
          )}
          <div className="relative">
            <input
              ref={ref}
              id={inputId}
              name={name}
              aria-invalid={error ? true : undefined}
              className={cn(
                'w-full bg-transparent border-0 border-b rounded-none px-0 py-2.5 text-base text-white placeholder-stone-600 focus:outline-none transition-colors',
                error ? 'border-rose-500/70' : 'border-stone-700 focus:border-rose-500',
                rightAdornment ? 'pr-10' : undefined,
                className,
              )}
              {...props}
            />
            {rightAdornment && (
              <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center">{rightAdornment}</div>
            )}
          </div>
          {error && <p className="text-rose-300 text-xs font-medium">{error}</p>}
        </div>
      );
    }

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
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            name={name}
            aria-invalid={error ? true : undefined}
            className={cn(
              'w-full bg-stone-950/50 border rounded-xl px-4 py-3 text-stone-100 placeholder-stone-700 focus:outline-none transition-all text-sm font-medium shadow-inner',
              error ? 'border-rose-500/50' : 'border-stone-800 focus:border-rose-500/50',
              rightAdornment ? 'pr-12' : undefined,
              className,
            )}
            {...props}
          />
          {rightAdornment && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center">{rightAdornment}</div>
          )}
        </div>
        {error && <p className="text-rose-300 text-[10px] font-bold tracking-tight ml-1">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';
