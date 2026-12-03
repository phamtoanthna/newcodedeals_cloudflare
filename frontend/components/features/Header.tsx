'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { cn, trackEvent } from '@/lib';

export interface HeaderCategoryItem {
  name: string;
  slug: string;
  productCount: number;
}

export interface HeaderSuggestionItem {
  label: string;
  href: string;
  type: 'Brand' | 'Category' | 'Product';
}

export interface HeaderProps {
  categories?: readonly HeaderCategoryItem[];
  suggestions?: readonly HeaderSuggestionItem[];
}

export function Header({ categories = [], suggestions = [] }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const matchingSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return suggestions
      .filter((s) => s.label.toLowerCase().includes(q))
      .slice(0, 6);
  }, [query, suggestions]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    trackEvent('search', { search_term: q, page_type: 'header' });
    setSearchFocused(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
        >
          <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-50 border border-slate-200 shrink-0 flex items-center justify-center">
            <Image
              src={siteConfig.brand.logoPath}
              alt={siteConfig.brand.name}
              width={36}
              height={36}
              priority
              className="w-full h-full object-contain p-0.5"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-extrabold tracking-tight text-slate-900 leading-none">
              {siteConfig.brand.name}
            </span>
            <span className="text-[10px] font-medium text-slate-500 mt-0.5 hidden sm:block">
              {siteConfig.brand.tagline}
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
          {siteConfig.nav.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            if (item.href === '/categories' && categories.length > 0) {
              return (
                <div
                  key={item.href}
                  className="relative"
                  onMouseEnter={() => setMegaOpen(true)}
                  onMouseLeave={() => setMegaOpen(false)}
                >
                  <Link
                    href={item.href}
                    className={cn(
                      'inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-semibold transition-colors',
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-700 hover:text-blue-600 hover:bg-slate-50'
                    )}
                  >
                    <span>{item.label}</span>
                    <svg className="w-3.5 h-3.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </Link>
                  {megaOpen && (
                    <div className="absolute left-0 top-full pt-1 w-72 z-50">
                      <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-2 space-y-1">
                        {categories.map((cat) => (
                          <Link
                            key={cat.slug}
                            href={`/categories/${cat.slug}`}
                            onClick={() => setMegaOpen(false)}
                            className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <span className="font-semibold">{cat.name}</span>
                            <span className="text-xs text-slate-400">{cat.productCount}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors',
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:text-blue-600 hover:bg-slate-50'
                )}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-blue-600 text-white leading-none">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 flex-1 max-w-xs justify-end">
          <div className="relative hidden sm:block w-full">
            <form onSubmit={handleSearchSubmit} role="search">
              <label htmlFor="header-search-input" className="sr-only">
                Search brands, categories, or products
              </label>
              <input
                id="header-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search stores or deals..."
                className="w-full min-h-[38px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </form>

            {searchFocused && matchingSuggestions.length > 0 && (
              <ul
                role="listbox"
                aria-label="Search suggestions"
                className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-50"
              >
                {matchingSuggestions.map((item) => (
                  <li key={`${item.type}-${item.href}`}>
                    <Link
                      href={item.href}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchFocused(false);
                        router.push(item.href);
                      }}
                      className="flex items-center justify-between px-3 py-2 text-sm hover:bg-blue-50"
                    >
                      <span className="font-medium text-slate-800 truncate">{item.label}</span>
                      <span className="text-[11px] font-semibold text-slate-400 ml-2 shrink-0">
                        {item.type}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href="/search"
            aria-label="Search deals and coupons"
            className="sm:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-100"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
              />
            </svg>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label="Toggle navigation menu"
            className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
        >
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between px-3 py-3 rounded-lg text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-700"
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-blue-600 text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
