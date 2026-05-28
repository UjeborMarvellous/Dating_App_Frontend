import React from 'react';
import { cn } from '../../lib/cn';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className, id, name, rows = 4, ...props }, ref) => {
    const textareaId = id || name;
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={textareaId} className="text-[9px] text-stone-500 font-black uppercase tracking-widest ml-1 block">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          name={name}
          rows={rows}
          aria-invalid={error ? true : undefined}
          className={cn(
            'w-full bg-stone-950/50 border rounded-xl px-4 py-3 text-stone-100 placeholder-stone-700 focus:outline-none transition-all text-sm font-medium shadow-inner resize-none',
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

Textarea.displayName = 'Textarea';
