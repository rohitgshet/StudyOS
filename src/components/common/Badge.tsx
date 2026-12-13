import React from 'react';
import { cn } from '../../lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'outline';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className,
}) => {
  const variants = {
    default: 'bg-muted text-muted-foreground border-transparent',
    primary: 'bg-primary/15 text-[#5F6248] dark:text-[#D1D4C1] border-primary/25',
    success: 'bg-success/15 text-[#45664B] dark:text-[#9BC4A2] border-success/25',
    warning: 'bg-accent/20 text-[#7A4F2B] dark:text-[#EBC8A6] border-accent/35',
    danger: 'bg-danger/12 text-[#A84444] dark:text-[#F29B9B] border-danger/25',
    outline: 'border border-border text-foreground bg-card/50',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 rounded-full',
    md: 'text-xs px-2.5 py-0.5 rounded-full',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium border transition-colors',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </span>
  );
};
