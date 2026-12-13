import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

interface TextRevealProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
}

/** Splits text into characters and animates them in sequentially. */
export const TextReveal: React.FC<TextRevealProps> = ({
  text,
  className,
  delay = 0,
  stagger = 0.018,
}) => {
  const chars = Array.from(text);

  return (
    <span className={cn('inline-block', className)} aria-label={text}>
      {chars.map((char, idx) => (
        <motion.span
          key={`${idx}-${char}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.18,
            delay: delay + idx * stagger,
            ease: [0.2, 0.9, 0.3, 1],
          }}
          className="inline-block whitespace-pre"
        >
          {char}
        </motion.span>
      ))}
    </span>
  );
};
