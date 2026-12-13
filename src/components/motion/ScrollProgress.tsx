import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

/** Fixed top HUD scroll progress hairline. */
export const ScrollProgress: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] z-50 origin-left bg-gradient-to-r from-hud-cyan via-hud-gold to-hud-cyan shadow-hud-cyan pointer-events-none"
    />
  );
};
