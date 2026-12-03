import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { getProductBySlug, getPublishedProducts } from '@/lib/data';
import { buildProductJsonLd, generateRouteMetadata } from '@/lib/seo';
import {
  calculateConsistentSavings,
  formatDisplayDate,
  formatPrice,
  formatSpecValue,
  getVerifiedSpecValue,
} from '@/lib';
import { Badge, JsonLdScript, StickyActionBar, buttonClasses } from '@/components/ui';
import {
  AffiliateDisclosure,
  AffiliateLink,
  Breadcrumbs,
  CouponsSection,
  DealCard,
  FaqList,
} from '@/components/features';


export async function generateStaticParams() {
  const products = await getPublishedProducts();
  const params = products.map((p) => ({ slug: p.slug })); return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const data = await getProductBySlug(params.slug);
  if (!data) {
    return generateRouteMetadata({
      title: 'Product Not Found',
      path: `/product/${params.slug}`,
      noindex: true,
    });
  }

  const { product } = data;
  const priceLabel = formatPrice(product.price, product.currency);
  const title = priceLabel
    ? `${product.name} (${priceLabel}) — Specs & Store Offer`
    : `${product.name} — Specs & Merchant Offer`;

  const descBody =
    product.description ||
    `View listed details and merchant pricing. ${siteConfig.labels.priceDisclaimer}`;
  const uniqueDescription = descBody.toLowerCase().startsWith(product.name.toLowerCase())
    ? descBody
    : `${product.name}${priceLabel ? ` (${priceLabel})` : ''} — ${descBody}`;

  return generateRouteMetadata({
    title,
    description: uniqueDescription.slice(0, 160),
    path: `/product/${product.slug}`,
    ogImage: product.image,
    noindex: product.noindex,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const data = await getProductBySlug(params.slug);
  if (!data) {
    notFound();
  }

  const { product, category, brand, relatedProducts, relatedCoupons } = data;
  const formattedPrice = formatPrice(product.price, product.currency);
  const formattedCompare = formatPrice(product.compareAtPrice, product.currency);
  const savings = calculateConsistentSavings(
    product.price,
    product.compareAtPrice,
    product.currency
  );
  const checkedDate = formatDisplayDate(product.priceCheckedAt);

  const verifiedSpecRows = (category?.attributes ?? [])
    .map((attr) => {
      const val = getVerifiedSpecValue(product, attr.key);
      const formatted = formatSpecValue(val, attr);
      return formatted ? { key: attr.key, label: attr.label, value: formatted } : null;
    })
    .filter((row): row is { key: string; label: string; value: string } => row !== null);

  const productJsonLd = buildProductJsonLd(product, `/product/${product.slug}`);

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    ...(category
      ? [{ name: category.name, path: `/categories/${category.slug}` }]
      : [{ name: 'Products', path: '/products' }]),
    { name: product.name, path: `/product/${product.slug}` },
  ];

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-24 md:pb-12 space-y-12">
        <JsonLdScript data={productJsonLd} />
        <Breadcrumbs items={breadcrumbs} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-8 shadow-sm">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] w-full rounded-xl bg-slate-50 border border-slate-200 overflow-hidden">
              <Image
                src={product.image}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-contain p-5"
              />
              {savings && (
                <div className="absolute top-3 left-3">
                  <Badge variant="accent">Save {savings.discountPercentage}%</Badge>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {brand && (
                  <Link
                    href={`/store/${brand.slug}`}
                    className="text-xs font-bold uppercase tracking-wider text-blue-700 hover:underline"
                  >
                    {brand.name}
                  </Link>
                )}
                {category && (
                  <Link
                    href={`/categories/${category.slug}`}
                    className="text-xs font-medium text-slate-500 hover:text-blue-600"
                  >
                    • {category.name}
                  </Link>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                {product.name}
              </h1>

              {formattedPrice && (
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-extrabold text-slate-900">{formattedPrice}</span>
                  {formattedCompare && savings && (
                    <>
                      <span className="text-lg text-slate-400 line-through">{formattedCompare}</span>
                      <Badge variant="success">Save {savings.formattedSavings}</Badge>
                    </>
                  )}
                  {checkedDate && (
                    <span className="text-xs text-slate-500">
                      {siteConfig.labels.priceCheckedPrefix} {checkedDate}
                    </span>
                  )}
                </div>
              )}

              {product.description && (
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {product.description}
                </p>
              )}
            </div>

            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row gap-3">
                <AffiliateLink
                  type="product"
                  itemId={product.id}
                  itemName={product.name}
                  brandName={product.brandName}
                  categorySlug={product.categorySlug}
                  pageType="product_detail"
                  className={buttonClasses({ variant: 'primary', size: 'lg', className: 'sm:min-w-[240px]' })}
                >
                  {product.brandName
                    ? `${siteConfig.labels.goToMerchantPrefix} ${product.brandName}`
                    : siteConfig.labels.checkMerchant}
                </AffiliateLink>

                {brand && (
                  <Link
                    href={`/store/${brand.slug}`}
                    className={buttonClasses({ variant: 'outline', size: 'lg' })}
                  >
                    More {brand.name} Offers
                  </Link>
                )}
              </div>

              <AffiliateDisclosure variant="compact" />
            </div>
          </div>
        </div>

        {verifiedSpecRows.length > 0 && (
          <section
            aria-labelledby="verified-specs-heading"
            className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-8 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="verified-specs-heading" className="text-xl font-bold text-slate-900">
                Specifications
              </h2>
              {product.specSourceUrl && (
                <a
                  href={product.specSourceUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Manufacturer Spec Sheet →
                </a>
              )}
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {verifiedSpecRows.map((spec) => (
                <div
                  key={spec.key}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200/80"
                >
                  <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {spec.label}
                  </dt>
                  <dd className="text-base font-bold text-slate-900 mt-1">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {relatedCoupons.length > 0 && (
          <CouponsSection
            coupons={relatedCoupons}
            title={brand ? `${brand.name} Coupons & Codes` : 'Related Merchant Coupons'}
            showViewAll={false}
            pageType="product_detail"
          />
        )}

        {relatedProducts.length > 0 && (
          <section aria-labelledby="related-products-heading" className="space-y-5">
            <h2 id="related-products-heading" className="text-2xl font-bold text-slate-900">
              Related Listings
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedProducts.map((item, idx) => (
                <DealCard
                  key={item.id}
                  product={item}
                  cardAttributes={
                    category?.attributes.filter((a) => a.showInCard) ?? []
                  }
                  pageType="product_related"
                  position={idx + 1}
                />
              ))}
            </div>
          </section>
        )}

        <FaqList faqs={product.faqs ?? []} />
      </div>

      <StickyActionBar>
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 truncate">{product.name}</div>
          <div className="text-xs font-extrabold text-blue-700">
            {formattedPrice ?? siteConfig.labels.checkPrice}
          </div>
        </div>
        <AffiliateLink
          type="product"
          itemId={product.id}
          itemName={product.name}
          brandName={product.brandName}
          categorySlug={product.categorySlug}
          pageType="product_sticky"
          className={buttonClasses({ variant: 'primary', size: 'md', className: 'shrink-0' })}
        >
          {siteConfig.labels.getDeal}
        </AffiliateLink>
      </StickyActionBar>
    </>
  );
}
