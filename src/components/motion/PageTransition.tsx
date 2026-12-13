import React from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface PageTransitionProps {
  viewKey: string;
  direction?: number;
  children: React.ReactNode;
}

/** Direction-aware slide + subtle scale + opacity view transition. */
export const PageTransition: React.FC<PageTransitionProps> = ({
  viewKey,
  direction = 1,
  children,
}) => {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={viewKey}
        initial={{ opacity: 0, y: 8 * direction, scale: 0.992 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6 * direction, scale: 0.994 }}
        transition={{ duration: 0.16, ease: [0.2, 0.9, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
