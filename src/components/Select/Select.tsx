import React from 'react';
import { cn } from '../../lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, options, placeholder, className, id, name, ...props }, ref) => {
    const selectId = id || name;
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={selectId} className="text-[9px] text-stone-500 font-black uppercase tracking-widest ml-1 block">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          name={name}
          className={cn(
            'w-full bg-stone-950/50 border border-stone-800 rounded-xl px-4 py-3 text-stone-100 focus:outline-none focus:border-rose-500/50 transition-all text-sm font-medium',
            className,
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled className="bg-stone-900">
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} className="bg-stone-900">
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  },
);

Select.displayName = 'Select';
