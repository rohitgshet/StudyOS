import React from 'react';

/** Holographic HUD shimmer loading skeleton for lazy-loaded views. */
export const ViewSkeleton: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 animate-fade-in" aria-busy="true" aria-label="Loading view">
      {/* Hero shimmer */}
      <div className="apple-glass-card rounded-[24px] p-6 sm:p-8 space-y-3 overflow-hidden relative">
        <div className="h-3 w-36 rounded-full bg-muted animate-pulse" />
        <div className="h-8 w-64 rounded-xl bg-muted animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-muted/70 animate-pulse" />
      </div>

      {/* KPI row shimmer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="apple-glass-card rounded-[20px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-muted animate-pulse" />
              <div className="h-8 w-8 rounded-xl bg-muted animate-pulse" />
            </div>
            <div className="h-7 w-16 rounded-lg bg-muted animate-pulse" />
            <div className="h-2.5 w-28 rounded bg-muted/70 animate-pulse" />
          </div>
        ))}
      </div>

      {/* Main grid shimmer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 apple-glass-card rounded-[20px] p-6 h-64 animate-pulse" />
        <div className="apple-glass-card rounded-[20px] p-6 h-64 animate-pulse" />
      </div>
    </div>
  );
};
