import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { BrandWithCounts } from '@/lib/data';

export interface StoresSectionProps {
  brands: readonly BrandWithCounts[];
  title?: string;
  showViewAll?: boolean;
}

export function StoresSection({
  brands,
  title = siteConfig.sections.storesTitle,
  showViewAll = true,
}: StoresSectionProps) {
  if (!brands || brands.length === 0) return null;

  return (
    <section aria-labelledby="stores-section-heading" className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 id="stores-section-heading" className="text-2xl font-bold text-slate-900">
            {title}
          </h2>
          <p className="text-sm text-slate-500 mt-1">{siteConfig.sections.storesSubtitle}</p>
        </div>
        {showViewAll && (
          <Link href="/stores" className="text-sm font-semibold text-blue-600 hover:underline shrink-0">
            {siteConfig.labels.viewAllStores} →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {brands.map((brand) => (
          <Link
            key={brand.id}
            href={`/store/${brand.slug}`}
            className="group flex flex-col items-center text-center p-4 bg-white border border-slate-200 rounded-[var(--radius-card)] hover:border-blue-400 hover:shadow-md transition-all"
          >
            <div className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden mb-3 flex items-center justify-center">
              <Image
                src={brand.logo}
                alt={brand.name}
                width={64}
                height={64}
                className="w-full h-full object-contain p-1.5 group-hover:scale-105 transition-transform"
              />
            </div>
            <span className="text-sm font-bold text-slate-900 group-hover:text-blue-600 truncate w-full">
              {brand.name}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              {brand.couponCount > 0 ? `${brand.couponCount} coupons` : `${brand.productCount} items`}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
