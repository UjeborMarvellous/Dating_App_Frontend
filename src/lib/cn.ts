export type ClassValue = string | number | null | false | undefined;

/** Joins class names, dropping falsy values. Keeps primitives free of a clsx dependency. */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(' ');
}
