import { twMerge } from 'tailwind-merge';

export type ClassValue = string | number | null | false | undefined;

/**
 * Joins class names (dropping falsy values) and resolves conflicting Tailwind
 * utilities via tailwind-merge, so a caller's override className always wins
 * over a primitive's base classes.
 */
export function cn(...classes: ClassValue[]): string {
  return twMerge(classes.filter(Boolean).join(' '));
}
