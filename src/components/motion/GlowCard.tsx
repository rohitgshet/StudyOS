import React from 'react';
import { cn } from '../../lib/utils';

interface GlowCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  accent?: 'cyan' | 'gold' | 'crimson';
  showBrackets?: boolean;
  animatedBorder?: boolean;
}

/** Holographic HUD card with corner brackets and optional animated border beam. */
export const GlowCard: React.FC<GlowCardProps> = ({
  children,
  className,
  accent = 'cyan',
  showBrackets = true,
  animatedBorder = false,
  ...props
}) => {
  const bracketColor =
    accent === 'gold'
      ? 'border-hud-gold/60'
      : accent === 'crimson'
      ? 'border-hud-crimson/60'
      : 'border-hud-cyan/60';

  const glowHover =
    accent === 'gold'
      ? 'hover:shadow-hud-gold'
      : accent === 'crimson'
      ? 'hover:shadow-hud-crimson'
      : 'hover:shadow-hud-cyan';

  return (
    <div
      className={cn(
        'relative apple-glass-card rounded-[20px] overflow-hidden group',
        glowHover,
        className
      )}
      {...props}
    >
      {animatedBorder && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[20px] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          style={{
            padding: '1px',
            background:
              'linear-gradient(90deg, transparent, rgba(56,189,248,0.55), rgba(245,185,66,0.55), transparent)',
            backgroundSize: '200% 100%',
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />
      )}

      {showBrackets && (
        <>
          <span aria-hidden="true" className={cn('pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l rounded-tl-[4px]', bracketColor)} />
          <span aria-hidden="true" className={cn('pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t border-r rounded-tr-[4px]', bracketColor)} />
          <span aria-hidden="true" className={cn('pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l rounded-bl-[4px]', bracketColor)} />
          <span aria-hidden="true" className={cn('pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r rounded-br-[4px]', bracketColor)} />
        </>
      )}

      {children}
    </div>
  );
};
