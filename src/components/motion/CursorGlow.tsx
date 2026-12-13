import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { useTheme } from '../../context/ThemeContext';

/** Soft trailing holographic energy glow following the pointer on desktop. */
export const CursorGlow: React.FC = () => {
  const { reduceEffects, theme } = useTheme();
  const [enabled, setEnabled] = useState(false);

  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const smoothX = useSpring(mouseX, { stiffness: 220, damping: 28 });
  const smoothY = useSpring(mouseY, { stiffness: 220, damping: 28 });

  useEffect(() => {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isCoarse || prefersReduced || reduceEffects) {
      setEnabled(false);
      return;
    }
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX - 180);
      mouseY.set(e.clientY - 180);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [reduceEffects, mouseX, mouseY]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: smoothX, y: smoothY }}
      className="pointer-events-none fixed top-0 left-0 w-[360px] h-[360px] rounded-full z-0"
    >
      <div
        className="w-full h-full rounded-full blur-3xl"
        style={{
          background:
            theme === 'dark'
              ? 'radial-gradient(circle, rgba(56,189,248,0.11) 0%, rgba(245,185,66,0.05) 45%, transparent 70%)'
              : 'radial-gradient(circle, rgba(14,165,233,0.10) 0%, rgba(245,158,11,0.04) 45%, transparent 70%)',
        }}
      />
    </motion.div>
  );
};
