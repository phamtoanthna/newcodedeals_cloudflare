import React from 'react';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { CategoryWithCounts } from '@/lib/data';
import { Badge } from '@/components/ui';

export interface CategorySectionProps {
  categories: readonly CategoryWithCounts[];
  title?: string;
}

export function CategorySection({
  categories,
  title = siteConfig.sections.categoriesTitle,
}: CategorySectionProps) {
  if (!categories || categories.length === 0) return null;

  return (
    <section aria-labelledby="categories-section-heading" className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 id="categories-section-heading" className="text-2xl font-bold text-slate-900">
            {title}
          </h2>
          <p className="text-sm text-slate-500 mt-1">{siteConfig.sections.categoriesSubtitle}</p>
        </div>
        <Link href="/categories" className="text-sm font-semibold text-blue-600 hover:underline shrink-0">
          All Categories →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="group flex flex-col justify-between p-6 bg-white border border-slate-200 rounded-[var(--radius-card)] hover:border-blue-400 hover:shadow-md transition-all"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {cat.isPrimary && <Badge variant="primary">Primary</Badge>}
                {cat.productCount > 0 && (
                  <Badge variant="neutral">
                    {cat.productCount} {cat.productCount === 1 ? 'model' : 'models'}
                  </Badge>
                )}
                {cat.couponCount > 0 && (
                  <Badge variant="neutral">
                    {cat.couponCount} {cat.couponCount === 1 ? 'coupon' : 'coupons'}
                  </Badge>
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                {cat.name}
              </h3>
              {cat.description && (
                <p className="text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              )}
            </div>

            <span className="mt-4 inline-flex items-center text-sm font-semibold text-blue-600">
              Compare & Browse →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
