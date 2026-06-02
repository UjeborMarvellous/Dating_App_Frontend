import React, { useEffect, useMemo, useRef, useState } from 'react';

interface WheelPickerProps {
  /** Sequential range bounds (inclusive). Ignored when `items` is provided. */
  min?: number;
  max?: number;
  /** Explicit value list (e.g. non-uniform distance steps). Takes precedence over min/max. */
  items?: number[];
  value: number;
  onChange: (value: number) => void;
  /** Faint unit rendered after the centred value (e.g. "km", "Jahre"). */
  suffix?: string;
  ariaLabel?: string;
}

const ITEM_H = 44; // px — height of one row
const VISIBLE = 5; // odd, so a row sits dead-centre
const PAD = ((VISIBLE - 1) / 2) * ITEM_H; // top/bottom spacer so first/last can centre

/**
 * Vertical scroll-snap wheel picker. CSS scroll-snap does the physics; we read the
 * settled scrollTop to derive the centred index and commit it. Built with stock CSS
 * only (no wheel-picker dependency).
 */
export const WheelPicker: React.FC<WheelPickerProps> = ({ min, max, items, value, onChange, suffix, ariaLabel }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const commitTimer = useRef<number | null>(null);
  // Tracks the value we last pushed up, so the echoed `value` prop doesn't fight a live scroll.
  const lastCommitted = useRef<number>(value);

  const values = useMemo(() => {
    if (items && items.length > 0) return items;
    const lo = min ?? 0;
    const hi = max ?? 0;
    const arr: number[] = [];
    for (let i = lo; i <= hi; i++) arr.push(i);
    return arr;
  }, [items, min, max]);

  const indexOfValue = (v: number) => {
    const exact = values.indexOf(v);
    if (exact !== -1) return exact;
    // Nearest neighbour for non-uniform / out-of-list values.
    let best = 0;
    let bestDist = Infinity;
    values.forEach((item, i) => {
      const d = Math.abs(item - v);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  };

  const [activeIndex, setActiveIndex] = useState(() => indexOfValue(value));

  // Position on mount.
  useEffect(() => {
    const idx = indexOfValue(value);
    setActiveIndex(idx);
    if (scrollRef.current) scrollRef.current.scrollTop = idx * ITEM_H;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-position only when the value changed from the OUTSIDE (e.g. parent clamped it),
  // never on the echo of our own commit.
  useEffect(() => {
    if (value === lastCommitted.current) return;
    lastCommitted.current = value;
    const idx = indexOfValue(value);
    setActiveIndex(idx);
    if (scrollRef.current) scrollRef.current.scrollTop = idx * ITEM_H;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => () => {
    if (commitTimer.current) window.clearTimeout(commitTimer.current);
  }, []);

  const settleOn = (idx: number) => {
    const bounded = Math.min(Math.max(idx, 0), values.length - 1);
    if (bounded !== activeIndex) setActiveIndex(bounded);
    if (commitTimer.current) window.clearTimeout(commitTimer.current);
    commitTimer.current = window.setTimeout(() => {
      const v = values[bounded];
      lastCommitted.current = v;
      if (v !== value) onChange(v);
    }, 110);
  };

  const handleScroll = () => {
    if (!scrollRef.current) return;
    settleOn(Math.round(scrollRef.current.scrollTop / ITEM_H));
  };

  const handleSelect = (idx: number) => {
    if (scrollRef.current) scrollRef.current.scrollTo({ top: idx * ITEM_H, behavior: 'smooth' });
    settleOn(idx);
  };

  return (
    <div
      className="relative select-none"
      style={{ height: VISIBLE * ITEM_H }}
      role="listbox"
      aria-label={ariaLabel}
    >
      {/* Centre highlight band */}
      <div
        className="pointer-events-none absolute inset-x-0 z-20 rounded-2xl border-y border-rose-500/30 bg-rose-500/5"
        style={{ top: PAD, height: ITEM_H }}
      />
      {/* Top / bottom fade masks */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-stone-950 to-transparent" style={{ height: PAD }} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-stone-950 to-transparent" style={{ height: PAD }} />

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto snap-y snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div style={{ height: PAD }} />
        {values.map((v, i) => {
          const isActive = i === activeIndex;
          return (
            <button
              type="button"
              key={v}
              onClick={() => handleSelect(i)}
              aria-selected={isActive}
              role="option"
              className={`flex w-full snap-center items-center justify-center gap-1.5 transition-all duration-150 ${
                isActive ? 'text-white' : 'text-stone-600'
              }`}
              style={{ height: ITEM_H }}
            >
              <span className={isActive ? 'text-3xl font-black tracking-tighter' : 'text-lg font-bold'}>{v}</span>
              {suffix && isActive && <span className="text-xs font-bold uppercase tracking-widest text-stone-500">{suffix}</span>}
            </button>
          );
        })}
        <div style={{ height: PAD }} />
      </div>
    </div>
  );
};
