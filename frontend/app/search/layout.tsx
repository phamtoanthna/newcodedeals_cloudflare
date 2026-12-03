import React from 'react';
import { generateRouteMetadata } from '@/lib/seo';

export const metadata = generateRouteMetadata({
  title: 'Search Offers & Stores',
  description: 'Search listed coupons, merchant stores, and product deals on NewCodeDeals.',
  path: '/search',
  noindex: true,
});

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
