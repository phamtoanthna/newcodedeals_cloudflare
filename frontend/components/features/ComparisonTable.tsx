'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { Category, Product } from '@/lib/schemas';
import {
  computeFactualHighlights,
  formatPrice,
  formatSpecValue,
  getComparisonAttributes,
  getVerifiedSpecValue,
} from '@/lib';
import { Badge, buttonClasses } from '@/components/ui';
import { AffiliateLink } from './AffiliateLink';

export interface ComparisonTableProps {
  category: Category;
  products: readonly Product[];
  pageType?: string;
}

export function ComparisonTable({
  category,
  products,
  pageType = 'category',
}: ComparisonTableProps) {
  const [sortKey, setSortKey] = useState<'default' | 'price-asc' | 'price-desc' | string>('default');

  const columns = useMemo(
    () => getComparisonAttributes(category, products),
    [category, products]
  );

  const highlightBadges = useMemo(
    () => computeFactualHighlights(category, products),
    [category, products]
  );

  const sortedProducts = useMemo(() => {
    const list = [...products];
    if (sortKey === 'default') return list;

    if (sortKey === 'price-asc') {
      return list.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
    }
    if (sortKey === 'price-desc') {
      return list.sort((a, b) => (b.price || 0) - (a.price || 0));
    }

    return list.sort((a, b) => {
      const av = getVerifiedSpecValue(a, sortKey);
      const bv = getVerifiedSpecValue(b, sortKey);
      if (typeof av === 'number' && typeof bv === 'number') return bv - av;
      if (av === null && bv !== null) return 1;
      if (av !== null && bv === null) return -1;
      return String(av ?? '').localeCompare(String(bv ?? ''));
    });
  }, [products, sortKey]);

  if (products.length < 2) return null;

  const sortableNumericCols = columns.filter((c) => c.type === 'number' && c.sortable !== false);

  return (
    <section aria-labelledby="comparison-table-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 id="comparison-table-heading" className="text-xl font-bold text-slate-900">
            Side-by-Side Comparison ({products.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {siteConfig.labels.priceDisclaimer}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="comparison-sort" className="text-xs font-semibold text-slate-600">
            Sort by:
          </label>
          <select
            id="comparison-sort"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <option value="default">Featured Order</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            {sortableNumericCols.map((col) => (
              <option key={col.key} value={col.key}>
                {col.label}: High to Low
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto bg-white border border-slate-200 rounded-[var(--radius-card)] shadow-sm">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
              <th className="sticky left-0 z-20 bg-slate-50 px-4 py-3.5 min-w-[200px] border-r border-slate-200">
                Product
              </th>
              <th className="px-4 py-3.5 whitespace-nowrap">Price</th>
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-3.5 whitespace-nowrap">
                  {col.label}
                </th>
              ))}
              <th className="px-4 py-3.5 text-right whitespace-nowrap">Merchant Offer</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {sortedProducts.map((product, idx) => {
              const priceFormatted = formatPrice(product.price, product.currency);
              const productBadges = highlightBadges.get(product.id) ?? [];

              return (
                <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="sticky left-0 z-10 bg-white px-4 py-3.5 border-r border-slate-200 align-top">
                    <div className="space-y-1">
                      <Link
                        href={`/product/${product.slug}`}
                        className="font-bold text-slate-900 hover:text-blue-600 block leading-snug"
                      >
                        {product.name}
                      </Link>
                      {product.brandName && (
                        <span className="text-xs text-slate-500 block">{product.brandName}</span>
                      )}
                      {productBadges.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {productBadges.map((b) => (
                            <Badge key={b} variant="primary">
                              {b}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 font-bold text-slate-900 whitespace-nowrap align-middle">
                    {priceFormatted ?? (
                      <span className="text-xs font-normal text-slate-500">
                        {siteConfig.labels.notSpecified}
                      </span>
                    )}
                  </td>

                  {columns.map((col) => {
                    const val = getVerifiedSpecValue(product, col.key);
                    const formatted = formatSpecValue(val, col);
                    return (
                      <td key={col.key} className="px-4 py-3.5 text-slate-700 whitespace-nowrap align-middle">
                        {formatted ?? (
                          <span className="text-xs text-slate-400">
                            {siteConfig.labels.notSpecified}
                          </span>
                        )}
                      </td>
                    );
                  })}

                  <td className="px-4 py-3.5 text-right whitespace-nowrap align-middle">
                    <AffiliateLink
                      type="product"
                      itemId={product.id}
                      itemName={product.name}
                      brandName={product.brandName}
                      categorySlug={product.categorySlug}
                      pageType={pageType}
                      position={idx + 1}
                      className={buttonClasses({ variant: 'primary', size: 'sm' })}
                    >
                      {siteConfig.labels.getDeal}
                    </AffiliateLink>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
