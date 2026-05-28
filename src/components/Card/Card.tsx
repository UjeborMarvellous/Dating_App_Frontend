import React from 'react';
import { cn } from '../../lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {}

export const Card: React.FC<CardProps> = ({ className, children, ...props }) => (
  <div
    className={cn('bg-stone-900/40 backdrop-blur-2xl border border-white/5 rounded-3xl p-6 shadow-2xl', className)}
    {...props}
  >
    {children}
  </div>
);
