import React from 'react';
import { cn } from '../../lib/utils';
import { sound } from '../../lib/sound';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className,
  variant = 'primary',
  size = 'md',
  icon,
  onClick,
  disabled,
  ...props
}) => {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      sound.playTick();
      onClick?.(e);
    }
  };

  const variants = {
    primary:
      'bg-[#252522] hover:bg-[#3A3A35] text-[#F7F5F0] dark:bg-[#B3B69A] dark:hover:bg-[#C3C6AB] dark:text-[#111210] shadow-subtle border border-black/10 dark:border-white/10',
    secondary:
      'bg-[#F0EDE6]/90 dark:bg-white/[0.07] text-foreground hover:bg-[#EAE7DF] dark:hover:bg-white/[0.12] border border-border backdrop-blur-md',
    outline:
      'border border-border bg-card/70 dark:bg-white/[0.04] hover:bg-card dark:hover:bg-white/[0.08] text-foreground backdrop-blur-md shadow-subtle',
    ghost:
      'hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-muted-foreground hover:text-foreground',
    danger:
      'bg-[#C45C5C]/10 dark:bg-[#C45C5C]/15 text-[#A84444] dark:text-[#F29B9B] hover:bg-[#C45C5C]/20 border border-[#C45C5C]/25 backdrop-blur-md',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 rounded-xl gap-1.5',
    md: 'text-sm px-4 py-2 rounded-xl gap-2',
    lg: 'text-base px-5 py-2.5 rounded-2xl gap-2.5',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]',
        variants[variant],
        sizes[size],
        className
      )}
      onClick={handleClick}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </button>
  );
};
