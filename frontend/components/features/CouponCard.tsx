'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { Coupon } from '@/lib/schemas';
import { buildGoPath, formatCouponDiscount, formatDisplayDate, trackEvent } from '@/lib';
import { Badge, Button } from '@/components/ui';
import { useCouponModal } from './CouponContext';

export interface CouponCardProps {
  coupon: Coupon;
  pageType?: string;
  position?: number;
}

function maskCouponCode(code: string): string {
  const clean = code.trim();
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 4)}***`;
}

export function CouponCard({ coupon, pageType = 'catalog', position }: CouponCardProps) {
  const { openCouponModal } = useCouponModal();
  const discountLabel = formatCouponDiscount(coupon);
  const hasCode = Boolean(coupon.code && coupon.code.trim().length > 0);
  const expiresFormatted = formatDisplayDate(coupon.expiresAt);
  const verifiedLabel =
    coupon.verificationStatus === 'tested' && coupon.lastTestedDate
      ? `Verified ${formatDisplayDate(coupon.lastTestedDate) ?? coupon.lastTestedDate}`
      : null;

  const handleOpen = () => {
    trackEvent(hasCode ? 'click_get_code' : 'click_get_deal', {
      brand: coupon.brand?.name,
      category: coupon.categorySlug,
      item_id: coupon.id,
      item_name: coupon.name,
      item_type: 'coupon',
      page_type: pageType,
      position,
    });

    if (hasCode && coupon.code) {
      try {
        navigator.clipboard?.writeText(coupon.code).catch(() => {});
        trackEvent('copy_code', {
          brand: coupon.brand?.name,
          category: coupon.categorySlug,
          item_id: coupon.id,
          item_name: coupon.name,
          item_type: 'coupon',
          page_type: pageType,
          position,
        });
      } catch {
        // Ignore clipboard denial
      }
      window.open(buildGoPath('coupon', coupon.id), '_blank', 'noopener,noreferrer');
    }

    openCouponModal(coupon);
  };

  return (
    <article className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-[var(--radius-card)] p-4 sm:p-5 shadow-sm hover:border-blue-300 hover:shadow-md transition-all">
      <div className="flex items-start gap-4 min-w-0">
        {coupon.brand?.logo && (
          <Link
            href={coupon.brand.slug ? `/store/${coupon.brand.slug}` : '#'}
            className="w-14 h-14 shrink-0 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center"
          >
            <Image
              src={coupon.brand.logo}
              alt={coupon.brand.name}
              width={56}
              height={56}
              className="w-full h-full object-contain p-1.5"
            />
          </Link>
        )}

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {discountLabel && <Badge variant="primary">{discountLabel}</Badge>}
            {coupon.brand?.name && coupon.brand?.slug && (
              <Link
                href={`/store/${coupon.brand.slug}`}
                className="text-xs font-semibold text-slate-600 hover:text-blue-600"
              >
                {coupon.brand.name}
              </Link>
            )}
            {hasCode && coupon.code && (
              <Badge variant="neutral" className="font-mono">
                {maskCouponCode(coupon.code)}
              </Badge>
            )}
          </div>

          <h3 className="text-base font-bold text-slate-900 leading-snug truncate">
            {coupon.slug ? (
              <Link href={`/coupon/${coupon.slug}`} className="hover:text-blue-600 transition-colors">
                {coupon.name}
              </Link>
            ) : (
              coupon.name
            )}
          </h3>

          {coupon.description && coupon.description !== coupon.name && (
            <p className="text-xs sm:text-sm text-slate-600 line-clamp-2">{coupon.description}</p>
          )}

          {(verifiedLabel || expiresFormatted) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              {verifiedLabel && <span>{verifiedLabel}</span>}
              {expiresFormatted && <span>Expires {expiresFormatted}</span>}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 sm:w-44">
        <Button type="button" variant="primary" size="md" fullWidth onClick={handleOpen}>
          {hasCode ? siteConfig.labels.getCode : siteConfig.labels.getDeal}
        </Button>
      </div>
    </article>
  );
}
