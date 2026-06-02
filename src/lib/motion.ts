/**
 * Reveal motion system — single source of truth for app-wide animation.
 *
 * Built on Framer Motion's lightweight `m` + `LazyMotion`/`domAnimation` path so
 * only the gesture + animation feature set is bundled (drag/layout are excluded).
 * Wrap the app once in `<LazyMotion features={domAnimation}>` and consume the
 * `m.*` components — never the full `motion.*` import — to keep the footprint small.
 *
 * Rules baked in here so every surface speaks one motion language:
 *  - Animate only `transform` and `opacity` (GPU-friendly, 60fps on mid phones).
 *  - Durations stay snappy (~0.2–0.4s).
 *  - The entrance ease mirrors the shipped Onboarding logo-zoom curve.
 *  - Reduced motion collapses every variant to opacity-only / no movement. The
 *    app is also wrapped in `<MotionConfig reducedMotion="user">` as a belt-and-
 *    braces global, and the `usePageVariants` hook degrades structurally too.
 */
import type { Variants, Transition } from 'framer-motion';
import { useReducedMotion } from 'framer-motion';

// Re-export the Framer surface the app uses, so consumers pull motion from one module.
export { LazyMotion, domAnimation, m, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
export type { HTMLMotionProps, Variants, Transition } from 'framer-motion';

// --- Tokens ---------------------------------------------------------------

/** Snappy, mobile-friendly durations (seconds). */
export const duration = {
  fast: 0.2,
  base: 0.3,
  slow: 0.4,
} as const;

/** Shared easing curves. `reveal` matches the Onboarding logo-zoom entrance. */
export const ease = {
  reveal: [0.16, 1, 0.3, 1] as [number, number, number, number],
  standard: [0.4, 0, 0.2, 1] as [number, number, number, number],
  out: [0.4, 0, 1, 1] as [number, number, number, number],
};

/** Standard spring for small knob/toggle movement. */
export const spring: Transition = { type: 'spring', stiffness: 500, damping: 32, mass: 0.7 };

// --- Page / view transitions ----------------------------------------------

/** Tab switches (home/matches/profile): cross-fade with a small vertical lift. */
export const pageTab: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.reveal } },
  exit: { opacity: 0, y: -8, transition: { duration: duration.fast, ease: ease.standard } },
};

/** Navigational pushes (detail/chat full-screen overlays): slide in/out from the right. */
export const pagePush: Variants = {
  initial: { opacity: 0, x: '12%' },
  animate: { opacity: 1, x: 0, transition: { duration: duration.base, ease: ease.reveal } },
  exit: { opacity: 0, x: '12%', transition: { duration: duration.fast, ease: ease.standard } },
};

/** Neutral opacity-only fade — onboarding/auth own their internal mount entrance. */
export const pageFade: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: duration.base } },
  exit: { opacity: 0, transition: { duration: duration.fast } },
};

/**
 * Reduced-motion-aware view-transition selector. Tabs lift+fade, detail/chat push
 * from the right, onboarding/auth get a neutral fade (so the route wrapper never
 * fights their own CSS entrance). With reduced motion, everything collapses to a
 * plain opacity fade — no movement.
 */
export function usePageVariants(view: string): Variants {
  const reduced = useReducedMotion();
  if (reduced) return pageFade;
  if (view === 'detail' || view === 'chat') return pagePush;
  if (view === 'onboarding' || view === 'auth') return pageFade;
  return pageTab;
}

// --- Staggered lists / grids ----------------------------------------------

export const listContainer: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } },
};

export const listItem: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.reveal } },
};

// --- Chat message entrance -------------------------------------------------

/** New messages animate in (enter only; key off message id so history is static). */
export const messageVariants: Variants = {
  initial: { opacity: 0, y: 10, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: duration.base, ease: ease.reveal } },
};

// --- Sheets / modals / toasts / overlays ----------------------------------

/** Bottom sheets, modals, toasts, settings panel — lift in, drop out. */
export const sheetVariants: Variants = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.reveal } },
  exit: { opacity: 0, y: 24, transition: { duration: duration.fast, ease: ease.standard } },
};

/** Dimmed backdrop behind a sheet/modal. */
export const overlayVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: duration.fast } },
  exit: { opacity: 0, transition: { duration: duration.fast } },
};

// --- Press / interaction ---------------------------------------------------

/**
 * Standard press feedback for interactive surfaces — replaces ad-hoc
 * `active:scale-*`. Spread onto an `m.*` element: `<m.button {...pressTap} />`.
 * Under reduced motion the scale transform is stripped automatically by the
 * app-level `<MotionConfig reducedMotion="user">`.
 */
export const pressTap = {
  whileTap: { scale: 0.95 },
} as const;
