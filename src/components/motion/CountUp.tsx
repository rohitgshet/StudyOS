import React, { useEffect, useState } from 'react';

interface CountUpProps {
  value: number;
  decimals?: number;
  durationMs?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

/** Smoothly counts from 0 (or previous value) to target number using rAF. */
export const CountUp: React.FC<CountUpProps> = ({
  value,
  decimals = 0,
  durationMs = 450,
  suffix = '',
  prefix = '',
  className = '',
}) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('reduce-effects');

    if (reduced) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const from = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return (
    <span className={className}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
};
