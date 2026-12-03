import React from 'react';
import { cn } from '@/lib';

export interface StickyActionBarProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Mobile-only sticky bottom CTA bar (hidden on md+ screens).
 */
export function StickyActionBar({ children, className }: StickyActionBarProps) {
  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 md:hidden bg-white/95 backdrop-blur border-t border-slate-200 px-4 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.08)]',
        className
      )}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {children}
      </div>
    </div>
  );
}
