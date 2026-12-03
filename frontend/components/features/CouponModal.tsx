'use client';

import React, { useEffect, useState } from 'react';
import { siteConfig } from '@/config/site';
import { Button, Modal, buttonClasses } from '@/components/ui';
import { formatCouponDiscount, formatDisplayDate, trackEvent } from '@/lib';
import { AffiliateLink } from './AffiliateLink';
import { useCouponModal } from './CouponContext';

export function CouponModal() {
  const { activeCoupon, closeCouponModal } = useCouponModal();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [activeCoupon]);

  if (!activeCoupon) return null;

  const hasCode = Boolean(activeCoupon.code && activeCoupon.code.trim().length > 0);
  const discountLabel = formatCouponDiscount(activeCoupon);
  const testedLabel =
    activeCoupon.verificationStatus === 'tested' && activeCoupon.lastTestedDate
      ? `${siteConfig.labels.lastTestedPrefix} ${formatDisplayDate(activeCoupon.lastTestedDate) ?? activeCoupon.lastTestedDate}`
      : siteConfig.labels.notYetTested;

  const handleCopy = async () => {
    if (!activeCoupon.code) return;
    try {
      await navigator.clipboard.writeText(activeCoupon.code);
      setCopied(true);
      trackEvent('copy_code', {
        brand: activeCoupon.brand?.name,
        category: activeCoupon.categorySlug,
        item_id: activeCoupon.id,
        item_name: activeCoupon.name,
        item_type: 'coupon',
        page_type: 'coupon_modal',
      });
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal open={Boolean(activeCoupon)} onClose={closeCouponModal} titleId="coupon-modal-title">
      <div className="p-6 pt-8 text-center">
        {discountLabel && (
          <span className="inline-block px-3 py-1 mb-3 text-xs font-bold tracking-wide text-blue-700 bg-blue-50 border border-blue-200 rounded-full">
            {discountLabel}
          </span>
        )}
        <h2 id="coupon-modal-title" className="text-lg font-bold text-slate-900 pr-6">
          {activeCoupon.name}
        </h2>
        {activeCoupon.brand?.name && (
          <p className="mt-1 text-sm text-slate-500">
            Merchant: <strong className="text-slate-700">{activeCoupon.brand.name}</strong>
          </p>
        )}

        <div className="mt-5 p-4 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
          {hasCode ? (
            <div className="flex flex-col sm:flex-row items-center gap-3 justify-between">
              <code className="text-lg font-mono font-bold tracking-wider text-slate-900 select-all px-2">
                {activeCoupon.code}
              </code>
              <Button type="button" size="sm" onClick={handleCopy} className="w-full sm:w-auto">
                {copied ? siteConfig.labels.copiedCode : siteConfig.labels.copyCode}
              </Button>
            </div>
          ) : (
            <p className="text-sm font-medium text-slate-700">{siteConfig.labels.linkAppliedNote}</p>
          )}
        </div>

        {activeCoupon.description && activeCoupon.description !== activeCoupon.name && (
          <p className="mt-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
            {activeCoupon.description}
          </p>
        )}

        <div className="mt-5">
          <AffiliateLink
            type="coupon"
            itemId={activeCoupon.id}
            itemName={activeCoupon.name}
            brandName={activeCoupon.brand?.name}
            categorySlug={activeCoupon.categorySlug}
            pageType="coupon_modal"
            className={buttonClasses({ variant: 'primary', size: 'lg', fullWidth: true })}
          >
            {activeCoupon.brand?.name
              ? `${siteConfig.labels.goToMerchantPrefix} ${activeCoupon.brand.name}`
              : siteConfig.labels.checkMerchant}
          </AffiliateLink>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          {testedLabel}. {siteConfig.labels.priceDisclaimer}
        </p>
      </div>
    </Modal>
  );
}
