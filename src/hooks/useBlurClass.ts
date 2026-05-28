export type BlurVariant = 'name' | 'nameSmall' | 'backdropLarge' | 'backdropMedium';

// Mirrors the per-reveal-level blur/opacity maps currently inlined in App.tsx.
const MAPS: Record<BlurVariant, Record<number, string>> = {
  name: {
    0: 'blur-[12px] opacity-20 select-none',
    1: 'blur-[8px] opacity-40 select-none',
    2: 'blur-[5px] opacity-60 select-none',
    3: 'blur-[2px] opacity-90',
  },
  nameSmall: {
    0: 'blur-[8px] opacity-20 select-none',
    1: 'blur-[5px] opacity-40 select-none',
    2: 'blur-[3px] opacity-60 select-none',
    3: 'blur-[1px] opacity-90',
  },
  backdropLarge: {
    0: 'blur-[80px] opacity-50',
    1: 'blur-[50px] opacity-60',
    2: 'blur-[25px] opacity-70',
    3: 'blur-[8px] opacity-90',
  },
  backdropMedium: {
    0: 'blur-[25px] opacity-50',
    1: 'blur-[18px] opacity-65',
    2: 'blur-[10px] opacity-80',
    3: 'blur-[4px] opacity-90',
  },
};

const DEFAULTS: Record<BlurVariant, string> = {
  name: '',
  nameSmall: '',
  backdropLarge: 'blur-0 opacity-100',
  backdropMedium: 'blur-0 opacity-100',
};

export function getBlurClass(level: number, variant: BlurVariant = 'name'): string {
  return MAPS[variant][level] ?? DEFAULTS[variant];
}

/** Hook form for ergonomic use in components; returns the stable getBlurClass helper. */
export function useBlurClass() {
  return getBlurClass;
}
