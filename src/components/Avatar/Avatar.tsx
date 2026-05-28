import React from 'react';
import { cn } from '../../lib/cn';

export interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: number;
  className?: string;
  /** Optional blur/opacity classes for the reveal-level system (see useBlurClass). */
  imageClassName?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ src, name, size = 48, className, imageClassName }) => {
  const initial = (name?.trim()?.[0] || '?').toUpperCase();
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-gradient-to-br from-stone-800 to-stone-900 flex items-center justify-center shrink-0',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt={name || ''} className={cn('h-full w-full object-cover', imageClassName)} />
      ) : (
        <span className="font-black text-stone-500" style={{ fontSize: size * 0.4 }} aria-hidden>
          {initial}
        </span>
      )}
    </div>
  );
};
