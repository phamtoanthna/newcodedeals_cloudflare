import React from 'react';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { buttonClasses } from '@/components/ui';
import { SearchForm } from '@/components/features';

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
      <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
        404 — Page Not Found
      </span>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
        We could not find that page
      </h1>
      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
        The listing, category, or coupon you requested may have been removed or moved to another URL. Search our directory or browse active categories below.
      </p>
      <div className="max-w-md mx-auto">
        <SearchForm placeholder={siteConfig.hero.searchPlaceholder} />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link href="/" className={buttonClasses({ variant: 'primary' })}>
          Go to Homepage
        </Link>
        <Link href="/categories" className={buttonClasses({ variant: 'outline' })}>
          Browse Categories
        </Link>
        <Link href="/stores" className={buttonClasses({ variant: 'outline' })}>
          Browse Stores
        </Link>
      </div>
    </div>
  );
}
