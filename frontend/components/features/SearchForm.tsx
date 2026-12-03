import React from 'react';
import { siteConfig } from '@/config/site';
import { cn } from '@/lib';

export interface SearchFormProps {
  defaultQuery?: string;
  placeholder?: string;
  className?: string;
  compact?: boolean;
}

export function SearchForm({
  defaultQuery = '',
  placeholder = siteConfig.hero.searchPlaceholder,
  className,
  compact = false,
}: SearchFormProps) {
  return (
    <form action="/search" method="GET" role="search" className={cn('relative w-full', className)}>
      <label htmlFor={compact ? 'footer-search-input' : 'main-search-input'} className="sr-only">
        {placeholder}
      </label>
      <div className="flex items-stretch bg-white border border-slate-300 rounded-xl overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-blue-600 focus-within:border-blue-600">
        <input
          id={compact ? 'footer-search-input' : 'main-search-input'}
          type="search"
          name="q"
          defaultValue={defaultQuery}
          placeholder={placeholder}
          className={cn(
            'flex-1 min-w-0 bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none',
            compact ? 'px-3.5 py-2.5 text-sm' : 'px-4 py-3 text-sm sm:text-base'
          )}
        />
        <button
          type="submit"
          className={cn(
            'bg-blue-600 hover:bg-blue-700 text-white font-semibold shrink-0 transition-colors cursor-pointer',
            compact ? 'px-4 text-xs sm:text-sm' : 'px-5 sm:px-6 text-sm sm:text-base'
          )}
        >
          {siteConfig.labels.searchButton}
        </button>
      </div>
    </form>
  );
}
