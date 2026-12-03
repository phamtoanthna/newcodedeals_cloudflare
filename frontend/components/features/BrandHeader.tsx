import React from 'react';
import Image from 'next/image';
import { siteConfig } from '@/config/site';
import type { BrandWithCounts } from '@/lib/data';
import { Badge, buttonClasses } from '@/components/ui';
import { AffiliateLink } from './AffiliateLink';

export interface BrandHeaderProps {
  brand: BrandWithCounts;
  pageType?: string;
}

export function BrandHeader({ brand, pageType = 'store' }: BrandHeaderProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden">
            <Image
              src={brand.logo}
              alt={`${brand.name} logo`}
              fill
              priority
              sizes="96px"
              className="object-contain p-2.5"
            />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {brand.couponCount > 0 && (
                <Badge variant="primary">
                  {brand.couponCount} {brand.couponCount === 1 ? 'Coupon' : 'Coupons'}
                </Badge>
              )}
              {brand.productCount > 0 && (
                <Badge variant="neutral">
                  {brand.productCount} {brand.productCount === 1 ? 'Product' : 'Products'}
                </Badge>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {brand.name} Coupons & Deals
            </h1>
            {brand.description && (
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                {brand.description}
              </p>
            )}
          </div>
        </div>

        {brand.websiteLink && (
          <div className="shrink-0">
            <AffiliateLink
              type="brand"
              itemId={brand.id}
              itemName={brand.name}
              brandName={brand.name}
              pageType={pageType}
              className={buttonClasses({ variant: 'primary', size: 'lg' })}
            >
              {siteConfig.labels.goToMerchantPrefix} {brand.name}
            </AffiliateLink>
          </div>
        )}
      </div>
    </section>
  );
}
