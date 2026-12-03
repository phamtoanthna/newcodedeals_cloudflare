import React from 'react';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { Coupon } from '@/lib/schemas';
import { CouponCard } from './CouponCard';

export interface CouponsSectionProps {
  coupons: readonly Coupon[];
  title?: string;
  showViewAll?: boolean;
  pageType?: string;
}

export function CouponsSection({
  coupons,
  title = siteConfig.sections.couponsTitle,
  showViewAll = true,
  pageType = 'home',
}: CouponsSectionProps) {
  if (!coupons || coupons.length === 0) return null;

  return (
    <section aria-labelledby="coupons-section-heading" className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 id="coupons-section-heading" className="text-2xl font-bold text-slate-900">
          {title}
        </h2>
        {showViewAll && (
          <Link href="/search" className="text-sm font-semibold text-blue-600 hover:underline shrink-0">
            {siteConfig.labels.viewAllCoupons} →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {coupons.map((coupon, idx) => (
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
