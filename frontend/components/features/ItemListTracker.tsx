'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib';

export interface ItemListTrackerProps {
  pageType: string;
  categorySlug?: string;
  brandName?: string;
  count: number;
}

export function ItemListTracker({
  pageType,
  categorySlug,
  brandName,
  count,
}: ItemListTrackerProps) {
  useEffect(() => {
    trackEvent('view_item_list', {
      page_type: pageType,
      category: categorySlug,
      brand: brandName,
      results_count: count,
    });
  }, [pageType, categorySlug, brandName, count]);

  return null;
}
