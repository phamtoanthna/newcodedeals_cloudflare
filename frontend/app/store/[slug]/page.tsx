import React from 'react';
import { notFound } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { getBrandBySlug, getPublishedBrands, getPublishedCategories } from '@/lib/data';
import { buildCollectionPageJsonLd, generateRouteMetadata } from '@/lib/seo';
import { getCardAttributes } from '../../_helpers';
import { JsonLdScript } from '@/components/ui';
import {
  AffiliateDisclosure,
  BrandHeader,
  Breadcrumbs,
  CouponsSection,
  DealCard,
  FaqList,
  ItemListTracker,
} from '@/components/features';


export async function generateStaticParams() {
  const brands = await getPublishedBrands();
  const params = brands.map((b) => ({ slug: b.slug })); return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const data = await getBrandBySlug(params.slug);
  if (!data) {
    return generateRouteMetadata({
      title: 'Store Not Found',
      path: `/store/${params.slug}`,
      noindex: true,
    });
  }

  const { brand } = data;
  return generateRouteMetadata({
    title: `${brand.name} Coupons, Promo Codes & Product Deals`,
    description: `Browse ${brand.couponCount} coupons and ${brand.productCount} listed products for ${brand.name}. ${siteConfig.labels.priceDisclaimer}`,
    path: `/store/${brand.slug}`,
    ogImage: brand.logo,
    noindex: brand.noindex,
  });
}

export default async function StoreDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const [data, categories] = await Promise.all([
    getBrandBySlug(params.slug),
    getPublishedCategories(),
  ]);

  if (!data) {
    notFound();
  }

  const { brand, products, coupons } = data;

  const jsonLd = buildCollectionPageJsonLd({
    title: `${brand.name} Coupons & Deals`,
    description: `${brand.name} merchant directory page on ${siteConfig.brand.name}`,
    path: `/store/${brand.slug}`,
    items: products.map((p) => ({
      name: p.name,
      path: `/product/${p.slug}`,
      image: p.image,
    })),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      <JsonLdScript data={jsonLd} />
      <ItemListTracker
        pageType="store"
        brandName={brand.name}
        count={products.length + coupons.length}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Stores', path: '/stores' },
          { name: brand.name, path: `/store/${brand.slug}` },
        ]}
      />

      <BrandHeader brand={brand} pageType="store_detail" />

      <AffiliateDisclosure />

      {coupons.length > 0 && (
        <CouponsSection
          coupons={coupons}
          title={`${brand.name} Coupons & Promo Codes (${coupons.length})`}
          showViewAll={false}
          pageType="store_detail"
        />
      )}

      {products.length > 0 && (
        <section aria-labelledby="store-products-heading" className="space-y-5">
          <h2 id="store-products-heading" className="text-2xl font-bold text-slate-900">
            {brand.name} Products ({products.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((product, idx) => (
              <DealCard
                key={product.id}
                product={product}
                cardAttributes={getCardAttributes(categories, product.categorySlug)}
                pageType="store_detail"
                position={idx + 1}
              />
            ))}
          </div>
        </section>
      )}

      <FaqList faqs={brand.faqs ?? []} title={`${brand.name} FAQs`} />
    </div>
  );
}
