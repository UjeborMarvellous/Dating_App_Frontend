import React, { useEffect } from 'react';

interface SplashProps {
  /** 'in' plays the entrance; 'out' plays the exit-reveal, then calls onExited. */
  phase: 'in' | 'out';
  onExited: () => void;
}

// Exit duration (overlay fade delay 0.05s + 0.55s) — kept in sync with the CSS below.
const EXIT_MS = 600;

/**
 * Opening splash — the brand moment. Renders as a full-screen overlay ON TOP of
 * the app. It scales the logo out to rest (entrance), holds, then on `phase:'out'`
 * reverses that motion — the logo scales back out while the black overlay fades —
 * revealing whatever is mounted behind it (login / onboarding / home).
 *
 * Scoped <style> on purpose: this can render in App's load state, and CSS keyframes
 * (not framer `m`) keep it independent of the LazyMotion provider — same pattern as
 * the original onboarding logo entrance, which now lives here instead.
 */
export const Splash: React.FC<SplashProps> = ({ phase, onExited }) => {
  // Drive exit completion off a timer — deterministic, and works under reduced
  // motion where `animationend` never fires.
  useEffect(() => {
    if (phase !== 'out') return;
    const id = setTimeout(onExited, EXIT_MS);
    return () => clearTimeout(id);
  }, [phase, onExited]);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-stone-950 flex flex-col items-center justify-center overflow-hidden ${
        phase === 'out' ? 'reveal-splash-out' : ''
      }`}
    >
      <style>{`
        @keyframes revealSplashZoom {
          0%   { transform: scale(2.6); opacity: 0; }
          55%  { opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes revealSplashWord {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes revealSplashZoomOut {
          from { transform: scale(1);   opacity: 1; }
          to   { transform: scale(2.6); opacity: 0; }
        }
        @keyframes revealSplashFadeOut {
          from { opacity: 1; }
          to   { opacity: 0; }
        }
        .reveal-splash-logo {
          animation: revealSplashZoom 1.5s cubic-bezier(0.16, 1, 0.3, 1) both;
          will-change: transform, opacity;
        }
        .reveal-splash-word {
          animation: revealSplashWord 0.7s ease-out both;
          animation-delay: 0.55s;
        }
        /* Exit-reveal: overlay fades out while the logo scales back out (mirror of entrance). */
        .reveal-splash-out {
          animation: revealSplashFadeOut 0.55s ease-in forwards;
          animation-delay: 0.05s;
        }
        .reveal-splash-out .reveal-splash-logo {
          animation: revealSplashZoomOut 0.55s cubic-bezier(0.7, 0, 0.84, 0) forwards;
        }
        .reveal-splash-out .reveal-splash-word {
          animation: revealSplashFadeOut 0.3s ease-in forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .reveal-splash-logo,
          .reveal-splash-word,
          .reveal-splash-out .reveal-splash-logo,
          .reveal-splash-out .reveal-splash-word {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
          .reveal-splash-out { animation: none !important; opacity: 0 !important; }
        }
      `}</style>

      {/* Ambient rose glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[45%] bg-rose-600/10 blur-[120px] rounded-full pointer-events-none" />

      <img
        src="/icons/icon-192.png"
        alt="Reveal"
        className="reveal-splash-logo w-24 h-24 rounded-[2rem] shadow-2xl shadow-rose-500/30 ring-1 ring-white/10 z-10"
      />
      <p className="reveal-splash-word mt-6 text-2xl font-black text-white uppercase tracking-[0.35em] z-10">
        Reveal
      </p>
    </div>
  );
};
