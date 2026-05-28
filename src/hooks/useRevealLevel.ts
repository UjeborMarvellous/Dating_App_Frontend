import { useMemo } from 'react';

/** Internal reveal levels run 0..4; the UI displays them as "Level 1..5". */
export const MAX_REVEAL_LEVEL = 4;

/** Seeded, deterministic name scrambling. Name becomes visible at level >= 3. */
export function scrambleName(name: string, userId: string, level: number): string {
  if (level >= 3) return name || 'Anonym';
  if (!name) return '••••••••';

  const id = userId || 'unknown';
  const seed = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const chars = name.split('');

  if (chars.length < 5) {
    const mysteryIcons = ['✧', '✦', '✶', '﹡'];
    chars.push(mysteryIcons[seed % mysteryIcons.length]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = (seed + i) % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export interface RevealInfo {
  level: number;
  /** 1-based level for display (internal 0..4 -> shown 1..5). */
  displayLevel: number;
  isNameVisible: boolean;
  isFullyRevealed: boolean;
}

export function useRevealLevel(level: number): RevealInfo {
  return useMemo(
    () => ({
      level,
      displayLevel: level + 1,
      isNameVisible: level >= 3,
      isFullyRevealed: level >= MAX_REVEAL_LEVEL,
    }),
    [level],
  );
}
