import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { BrandWithCounts } from '@/lib/data';
import { SearchForm } from './SearchForm';

export interface HeroProps {
  storeCount: number;
  featuredBrands: readonly BrandWithCounts[];
}

export function Hero({ storeCount, featuredBrands }: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/40 to-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {siteConfig.hero.headingPrefix}{' '}
            <span className="text-blue-600">{siteConfig.hero.headingHighlight}</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            {siteConfig.hero.subtitlePrefix}{' '}
            <strong className="text-slate-900">{storeCount}</strong>{' '}
            {siteConfig.hero.subtitleSuffix}
          </p>

          <div className="max-w-xl mx-auto pt-1">
            <SearchForm />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 max-w-4xl mx-auto">
          {siteConfig.hero.highlights.slice(0, 3).map((item) => (
            <div
              key={item.title}
              className="bg-white/90 border border-slate-200 rounded-xl px-4 py-3.5 text-center shadow-xs"
            >
              <div className="text-sm font-bold text-slate-900">{item.title}</div>
              <div className="text-xs text-slate-500 mt-0.5">{item.subtitle}</div>
            </div>
          ))}
        </div>

        {featuredBrands.length > 0 && (
          <div className="mt-8 pt-6 border-t border-slate-200/80">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {siteConfig.hero.featuredBrandsLabel}
              </span>
              <Link href="/stores" className="text-xs font-semibold text-blue-600 hover:underline">
                {siteConfig.labels.viewAllStores} →
              </Link>
            </div>
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {featuredBrands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/store/${brand.slug}`}
                  className="shrink-0 inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-sm transition-all min-h-[44px]"
                >
                  <Image
                    src={brand.logo}
                    alt={brand.name}
                    width={24}
                    height={24}
                    className="w-6 h-6 object-contain rounded"
                  />
                  <span className="text-xs sm:text-sm font-bold text-slate-800 whitespace-nowrap">
                    {brand.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
