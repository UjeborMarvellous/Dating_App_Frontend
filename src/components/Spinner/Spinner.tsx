import React from 'react';
import { Loader } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface SpinnerProps {
  size?: number;
  className?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 16, className }) => (
  <Loader className={cn('animate-spin', className)} style={{ width: size, height: size }} aria-hidden />
);
