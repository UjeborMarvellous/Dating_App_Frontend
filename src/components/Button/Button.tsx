import React from 'react';
import { cn } from '../../lib/cn';
import { Spinner } from '../Spinner/Spinner';
import { m, pressTap, type HTMLMotionProps } from '../../lib/motion';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
}

// active:scale-* removed in favour of the shared `pressTap` whileTap; spacing/visual classes unchanged.
const base =
  'inline-flex items-center justify-center gap-2 font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-xl shadow-rose-500/20 hover:from-rose-400 hover:to-rose-500',
  secondary: 'bg-stone-800 text-stone-100 border border-white/5 hover:bg-stone-700',
  ghost: 'bg-transparent text-stone-400 hover:text-stone-100 hover:bg-white/5',
  danger:
    'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-xl shadow-red-500/20 hover:from-red-400 hover:to-red-500',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-[9px]',
  md: 'px-4 py-3 text-[10px]',
  lg: 'px-6 py-4 text-[11px]',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', fullWidth, loading, disabled, className, children, ...props }, ref) => (
    <m.button
      ref={ref}
      {...pressTap}
      disabled={disabled || loading}
      className={cn(base, variantClasses[variant], sizeClasses[size], fullWidth && 'w-full', className)}
      {...props}
    >
      {loading ? <Spinner size={16} /> : children}
    </m.button>
  ),
);

Button.displayName = 'Button';
