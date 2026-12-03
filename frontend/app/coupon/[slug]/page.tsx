import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { getCouponBySlug, getPublishedCoupons } from '@/lib/data';
import { generateRouteMetadata } from '@/lib/seo';
import { formatCouponDiscount, formatDisplayDate } from '@/lib';
import { Badge, buttonClasses } from '@/components/ui';
import {
  AffiliateDisclosure,
  AffiliateLink,
  Breadcrumbs,
  CopyCodeButton,
  CouponsSection,
} from '@/components/features';


export async function generateStaticParams() {
  const coupons = await getPublishedCoupons();
  const params = coupons
    .filter((c) => Boolean(c.slug))
    .map((c) => ({ slug: c.slug as string })); return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const coupon = await getCouponBySlug(params.slug);
  if (!coupon) {
    return generateRouteMetadata({
      title: 'Coupon Not Found',
      path: `/coupon/${params.slug}`,
      noindex: true,
    });
  }

  return generateRouteMetadata({
    title: coupon.brand?.name
      ? `${coupon.name} — ${coupon.brand.name} Offer`
      : coupon.name,
    description: `${coupon.description} ${siteConfig.labels.priceDisclaimer}`,
    path: `/coupon/${coupon.slug || coupon.id}`,
    ogImage: coupon.brand?.logo,
  });
}

export default async function CouponDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const coupon = await getCouponBySlug(params.slug);
  if (!coupon) {
    notFound();
  }

  const allBrandCoupons = coupon.brand?.slug
    ? (await getPublishedCoupons({ brandSlug: coupon.brand.slug }))
        .filter((c) => c.id !== coupon.id)
        .slice(0, 6)
    : [];

  const discountLabel = formatCouponDiscount(coupon);
  const expiresLabel = formatDisplayDate(coupon.expiresAt);
  const testedLabel =
    coupon.verificationStatus === 'tested' && coupon.lastTestedDate
      ? `${siteConfig.labels.lastTestedPrefix} ${formatDisplayDate(coupon.lastTestedDate) ?? coupon.lastTestedDate}`
      : siteConfig.labels.notYetTested;

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    ...(coupon.brand
      ? [{ name: coupon.brand.name, path: `/store/${coupon.brand.slug}` }]
      : [{ name: 'Coupons', path: '/search' }]),
    { name: coupon.name, path: `/coupon/${coupon.slug || coupon.id}` },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      <Breadcrumbs items={breadcrumbs} />

      <article className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {coupon.brand?.logo && (
            <Link
              href={`/store/${coupon.brand.slug}`}
              className="relative w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden shrink-0"
            >
              <Image
                src={coupon.brand.logo}
                alt={coupon.brand.name}
                fill
                priority
                sizes="80px"
                className="object-contain p-2"
              />
            </Link>
          )}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {discountLabel && <Badge variant="primary">{discountLabel}</Badge>}
              {coupon.brand && (
                <Link
                  href={`/store/${coupon.brand.slug}`}
                  className="text-xs font-bold uppercase tracking-wider text-blue-700 hover:underline"
                >
                  {coupon.brand.name}
                </Link>
              )}
              <Badge variant="neutral">{coupon.code ? 'Promo Code' : 'Link Offer'}</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {coupon.name}
            </h1>
          </div>
        </div>

        {coupon.description && (
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{coupon.description}</p>
        )}

        <div className="p-5 bg-slate-50 border border-dashed border-slate-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {coupon.code ? (
            <>
              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Promo Code
                </div>
                <code className="text-xl sm:text-2xl font-mono font-extrabold text-slate-900 tracking-wider select-all">
                  {coupon.code}
                </code>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <CopyCodeButton
                  code={coupon.code}
                  couponId={coupon.id}
                  couponName={coupon.name}
                  brandName={coupon.brand?.name}
                  categorySlug={coupon.categorySlug}
                />
                <AffiliateLink
                  type="coupon"
                  itemId={coupon.id}
                  itemName={coupon.name}
                  brandName={coupon.brand?.name}
                  categorySlug={coupon.categorySlug}
                  pageType="coupon_detail"
                  className={buttonClasses({ variant: 'primary', size: 'lg' })}
                >
                  {coupon.brand?.name
                    ? `${siteConfig.labels.goToMerchantPrefix} ${coupon.brand.name}`
                    : siteConfig.labels.checkMerchant}
                </AffiliateLink>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-slate-700">{siteConfig.labels.linkAppliedNote}</p>
              <AffiliateLink
                type="coupon"
                itemId={coupon.id}
                itemName={coupon.name}
                brandName={coupon.brand?.name}
                categorySlug={coupon.categorySlug}
                pageType="coupon_detail"
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                {coupon.brand?.name
                  ? `${siteConfig.labels.goToMerchantPrefix} ${coupon.brand.name}`
                  : siteConfig.labels.checkMerchant}
              </AffiliateLink>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span>{testedLabel}</span>
          {expiresLabel && <span>Expires {expiresLabel}</span>}
        </div>

        <AffiliateDisclosure />
      </article>

      {allBrandCoupons.length > 0 && coupon.brand && (
        <CouponsSection
          coupons={allBrandCoupons}
          title={`More ${coupon.brand.name} Coupons`}
          showViewAll={false}
          pageType="coupon_detail_related"
        />
      )}
    </div>
  );
}
