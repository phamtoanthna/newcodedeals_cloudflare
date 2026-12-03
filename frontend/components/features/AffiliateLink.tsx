'use client';

import React from 'react';
import { buildGoPath, trackEvent, type TrackingEventName } from '@/lib';

export interface AffiliateLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  type: 'product' | 'coupon' | 'brand' | 'post';
  itemId: string;
  itemName: string;
  brandName?: string;
  categorySlug?: string;
  pageType?: string;
  position?: number;
  eventName?: TrackingEventName;
}

export function AffiliateLink({
  type,
  itemId,
  itemName,
  brandName,
  categorySlug,
  pageType = 'page',
  position,
  eventName = type === 'coupon' ? 'click_get_code' : 'click_get_deal',
  onClick,
  children,
  ...rest
}: AffiliateLinkProps) {
  const href = buildGoPath(type, itemId);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackEvent(eventName, {
      brand: brandName,
      category: categorySlug,
      item_id: itemId,
      item_name: itemName,
      item_type: type,
      page_type: pageType,
      position,
      destination: href,
    });
    onClick?.(e);
  };

  return (
    <a
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
      onClick={handleClick}
      {...rest}
    >
      {children}
    </a>
  );
}
