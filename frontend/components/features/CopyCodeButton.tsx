'use client';

import React, { useState } from 'react';
import { siteConfig } from '@/config/site';
import { trackEvent } from '@/lib';
import { Button } from '@/components/ui';

export interface CopyCodeButtonProps {
  code: string;
  couponId: string;
  couponName: string;
  brandName?: string;
  categorySlug?: string;
}

export function CopyCodeButton({
  code,
  couponId,
  couponName,
  brandName,
  categorySlug,
}: CopyCodeButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      trackEvent('copy_code', {
        brand: brandName,
        category: categorySlug,
        item_id: couponId,
        item_name: couponName,
        item_type: 'coupon',
        page_type: 'coupon_detail',
      });
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button type="button" variant="outline" size="lg" onClick={handleCopy}>
      {copied ? siteConfig.labels.copiedCode : siteConfig.labels.copyCode}
    </Button>
  );
}
