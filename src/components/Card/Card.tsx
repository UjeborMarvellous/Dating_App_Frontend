import React from 'react';
import { cn } from '../../lib/cn';
import { m, pressTap, type HTMLMotionProps } from '../../lib/motion';

export type CardProps = HTMLMotionProps<'div'>;

export const Card: React.FC<CardProps> = ({ className, children, ...props }) => (
  <m.div
    {...pressTap}
    className={cn('bg-stone-900/40 backdrop-blur-2xl border border-white/5 rounded-3xl p-6 shadow-2xl', className)}
    {...props}
  >
    {children}
  </m.div>
);
