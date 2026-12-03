import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { Product, SpecDefinition } from '@/lib/schemas';
import {
  calculateConsistentSavings,
  formatDisplayDate,
  formatPrice,
  formatSpecValue,
  getVerifiedSpecValue,
} from '@/lib';
import { Badge, buttonClasses } from '@/components/ui';
import { AffiliateLink } from './AffiliateLink';

export interface DealCardProps {
  product: Product;
  cardAttributes?: readonly SpecDefinition[];
  highlightBadges?: readonly string[];
  pageType?: string;
  position?: number;
  priorityImage?: boolean;
}

export function DealCard({
  product,
  cardAttributes = [],
  highlightBadges = [],
  pageType = 'catalog',
  position,
  priorityImage = false,
}: DealCardProps) {
  const formattedPrice = formatPrice(product.price, product.currency);
  const formattedCompare = formatPrice(product.compareAtPrice, product.currency);
  const savings = calculateConsistentSavings(
    product.price,
    product.compareAtPrice,
    product.currency
  );
  const checkedDate = formatDisplayDate(product.priceCheckedAt);

  const visibleSpecs = cardAttributes
    .map((attr) => {
      const val = getVerifiedSpecValue(product, attr.key);
      const formatted = formatSpecValue(val, attr);
      return formatted ? { key: attr.key, label: attr.label, value: formatted } : null;
    })
    .filter((item): item is { key: string; label: string; value: string } => item !== null)
    .slice(0, 3);

  return (
    <article className="group flex flex-col bg-white border border-slate-200 rounded-[var(--radius-card)] overflow-hidden shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-200">
      <Link
        href={`/product/${product.slug}`}
        className="flex items-center justify-center aspect-[4/3] w-full bg-slate-50 overflow-hidden relative"
      >
        <Image
          src={product.image}
          alt={product.name}
          width={400}
          height={300}
          priority={priorityImage}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="w-full h-full object-contain p-4 group-hover:scale-[1.03] transition-transform duration-200"
        />
        {savings && (
          <div className="absolute top-3 left-3">
            <Badge variant="accent">Save {savings.discountPercentage}%</Badge>
          </div>
        )}
      </Link>

      <div className="flex flex-col flex-1 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          {product.brandName && product.brandSlug && (
            <Link
              href={`/store/${product.brandSlug}`}
              className="text-xs font-semibold text-blue-700 hover:underline uppercase tracking-wide"
            >
              {product.brandName}
            </Link>
          )}
          {highlightBadges.slice(0, 2).map((badge) => (
            <Badge key={badge} variant="primary">
              {badge}
            </Badge>
          ))}
        </div>

        <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-2 mb-2">
          <Link href={`/product/${product.slug}`} className="hover:text-blue-600 transition-colors">
            {product.name}
          </Link>
        </h3>

        {visibleSpecs.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 py-2.5 my-2 border-y border-slate-100 text-xs">
            {visibleSpecs.map((spec) => (
              <div key={spec.key}>
                <dt className="text-slate-500">{spec.label}</dt>
                <dd className="font-semibold text-slate-800 truncate">{spec.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {product.description && visibleSpecs.length === 0 && (
          <p className="text-xs text-slate-600 line-clamp-2 mb-3">{product.description}</p>
        )}

        <div className="mt-auto pt-3 space-y-3">
          {formattedPrice && (
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-xl font-extrabold text-slate-900">{formattedPrice}</span>
              {formattedCompare && savings && (
                <span className="text-xs text-slate-400 line-through">{formattedCompare}</span>
              )}
              {checkedDate && (
                <span className="text-[11px] text-slate-500">
                  {siteConfig.labels.priceCheckedPrefix} {checkedDate}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <AffiliateLink
              type="product"
              itemId={product.id}
              itemName={product.name}
              brandName={product.brandName}
              categorySlug={product.categorySlug}
              pageType={pageType}
              position={position}
              className={buttonClasses({ variant: 'primary', size: 'md', fullWidth: true })}
            >
              {formattedPrice
                ? product.brandName
                  ? `${siteConfig.labels.getDealAtPrefix} ${product.brandName}`
                  : siteConfig.labels.getDeal
                : siteConfig.labels.checkPrice}
            </AffiliateLink>
            <Link
              href={`/product/${product.slug}`}
              className={buttonClasses({ variant: 'outline', size: 'md' })}
              aria-label={`View details for ${product.name}`}
            >
              Specs
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
