import React from 'react';
import { cn } from '../../lib/cn';
import { m, pressTap, type HTMLMotionProps } from '../../lib/motion';

export interface IconButtonProps extends HTMLMotionProps<'button'> {
  /** Required accessible label since the button has no text content. */
  label: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, className, children, ...props }, ref) => (
    <m.button
      ref={ref}
      aria-label={label}
      {...pressTap}
      className={cn(
        // active:scale-90 replaced by the shared `pressTap` whileTap; spacing/visual classes unchanged.
        'inline-flex items-center justify-center p-3 rounded-2xl bg-black/20 backdrop-blur-xl border border-white/5 text-stone-300 hover:bg-black/40 transition-all',
        className,
      )}
      {...props}
    >
      {children}
    </m.button>
  ),
);

IconButton.displayName = 'IconButton';
