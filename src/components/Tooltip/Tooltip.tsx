import React, { useEffect, useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
}

/**
 * Tap-to-toggle (mobile) plus hover/focus (desktop) tooltip.
 * Wrap an info trigger, e.g. <Tooltip content="..."><HelpCircle /></Tooltip>.
 */
export const Tooltip: React.FC<TooltipProps> = ({ content, children, side = 'top', className }) => {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <span
      ref={ref}
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex"
      >
        {children}
      </button>
      {open && (
        <span
          role="tooltip"
          id={id}
          className={cn(
            'absolute z-50 left-1/2 -translate-x-1/2 max-w-[60vw] w-max px-2.5 py-1.5 rounded-lg bg-stone-950 border border-white/10 text-stone-200 text-[10px] font-semibold leading-snug shadow-xl pointer-events-none',
            side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
            className,
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
};
