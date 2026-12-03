'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { Coupon } from '@/lib/schemas';
import { trackEvent } from '@/lib';
import { CouponCard } from './CouponCard';

export interface CouponCategoryTab {
  slug: string;
  name: string;
}

export interface CouponTabsProps {
  coupons: readonly Coupon[];
  categories: readonly CouponCategoryTab[];
  title?: string;
  pageType?: string;
}

export function CouponTabs({
  coupons,
  categories,
  title = 'Top Coupons Today',
  pageType = 'home',
}: CouponTabsProps) {
  const [activeTab, setActiveTab] = useState<string>('all');

  const tabs = useMemo(() => {
    const validCats = categories.filter((cat) =>
      coupons.some((c) => c.categorySlug === cat.slug)
    );
    return [{ slug: 'all', name: 'All' }, ...validCats];
  }, [categories, coupons]);

  const visibleCoupons = useMemo(() => {
    const filtered =
      activeTab === 'all'
        ? coupons
        : coupons.filter((c) => c.categorySlug === activeTab);
    return filtered.slice(0, 8);
  }, [coupons, activeTab]);

  if (coupons.length === 0) return null;

  const handleSelectTab = (slug: string) => {
    setActiveTab(slug);
    trackEvent('select_category_tab', {
      category: slug,
      page_type: pageType,
    });
  };

  return (
    <section aria-labelledby="top-coupons-heading" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 id="top-coupons-heading" className="text-2xl font-bold text-slate-900">
          {title}
        </h2>
        <Link href="/search" className="text-sm font-semibold text-blue-600 hover:underline shrink-0">
          {siteConfig.labels.viewAllCoupons} →
        </Link>
      </div>

      {tabs.length > 1 && (
        <div
          role="tablist"
          aria-label="Filter coupons by category"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.slug;
            return (
              <button
                key={tab.slug}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => handleSelectTab(tab.slug)}
                className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400'
                }`}
              >
                {tab.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleCoupons.map((coupon, idx) => (
          <CouponCard
            key={coupon.id}
            coupon={coupon}
            pageType={pageType}
            position={idx + 1}
          />
        ))}
      </div>
    </section>
  );
}
