import type { CategoryWithCounts } from '@/lib/data';
import type { Coupon, Product, SpecDefinition } from '@/lib/schemas';

export function getCardAttributes(
  categories: readonly CategoryWithCounts[],
  categorySlug?: string
): SpecDefinition[] {
  if (!categorySlug) return [];
  const cat = categories.find((c) => c.slug === categorySlug);
  if (!cat) return [];
  return [...cat.attributes]
    .filter((a) => a.showInCard)
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
}

export function getPublishedProductsSafe(
  products: readonly Product[],
  categorySlug: string
): Product[] {
  return products.filter((p) => p.categorySlug === categorySlug);
}

/**
 * Strips raw merchant affiliate URLs before passing data into Client Components
 * so outbound destinations are resolved strictly server-side via `/go/[type]/[id]`.
 */
export function stripClientAffiliateLinks(products: readonly Product[]): Product[] {
  return products.map((p) => ({ ...p, affiliateLink: '#' }));
}

export function stripClientCouponLinks(coupons: readonly Coupon[]): Coupon[] {
  return coupons.map((c) => ({
    ...c,
    affiliateLink: '#',
    brand: c.brand ? { ...c.brand, websiteLink: undefined } : undefined,
  }));
}
