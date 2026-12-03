import React from 'react';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { getHomePageData } from '@/lib/data';
import { buildCollectionPageJsonLd, generateRouteMetadata } from '@/lib/seo';
import { getCardAttributes, stripClientCouponLinks } from './_helpers';
import { JsonLdScript } from '@/components/ui';
import {
  AffiliateDisclosure,
  BlogSection,
  CouponTabs,
  DealCard,
  Hero,
  HowItWorksSection,
  ItemListTracker,
  StoresSection,
} from '@/components/features';


export async function generateMetadata() {
  const data = await getHomePageData();
  const dynamicDescription = `Compare ${data.stats.productCount} listed products and ${data.stats.couponCount} merchant coupons across ${data.stats.storeCount} partner stores. ${siteConfig.labels.priceDisclaimer}`;

  return generateRouteMetadata({
    title: siteConfig.seo.defaultTitle,
    description: dynamicDescription,
    path: '/',
  });
}

export default async function HomePage() {
  const data = await getHomePageData();
  const safeCoupons = stripClientCouponLinks(data.featuredCoupons);

  const showcaseCategories = data.categories
    .map((cat) => ({
      category: cat,
      items: data.allProducts.filter((p) => p.categorySlug === cat.slug).slice(0, 4),
    }))
    .filter((entry) => entry.items.length >= 2);

  const collectionJsonLd = buildCollectionPageJsonLd({
    title: siteConfig.seo.defaultTitle,
    description: siteConfig.seo.defaultDescription,
    path: '/',
    items: data.hotDeals.map((p) => ({
      name: p.name,
      path: `/product/${p.slug}`,
      image: p.image,
    })),
  });

  return (
    <>
      <JsonLdScript data={collectionJsonLd} />
      <ItemListTracker pageType="home" count={data.hotDeals.length} />

      <Hero
        storeCount={data.stats.storeCount}
        featuredBrands={data.brands.slice(0, 12)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12 sm:space-y-14">
        <AffiliateDisclosure variant="compact" />

        <CouponTabs
          coupons={safeCoupons}
          categories={data.categories.map((c) => ({ slug: c.slug, name: c.name }))}
          title="Top Coupons Today"
          pageType="home"
        />

        {data.hotDeals.length > 0 && (
          <section aria-labelledby="hot-deals-heading" className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 id="hot-deals-heading" className="text-2xl font-bold text-slate-900">
                  Hot Deals
                </h2>
                <p className="text-sm text-slate-500 mt-1">{siteConfig.sections.dealsSubtitle}</p>
              </div>
              <Link href="/products" className="text-sm font-semibold text-blue-600 hover:underline shrink-0">
                {siteConfig.labels.viewAllDeals} →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {data.hotDeals.map((product, idx) => (
                <DealCard
                  key={product.id}
                  product={product}
                  cardAttributes={getCardAttributes(data.categories, product.categorySlug)}
                  pageType="home_hot_deals"
                  position={idx + 1}
                  priorityImage={idx < 2}
                />
              ))}
            </div>
          </section>
        )}

        {showcaseCategories.map(({ category, items }) => (
          <section
            key={category.id}
            aria-labelledby={`cat-showcase-${category.slug}`}
            className="space-y-5"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  id={`cat-showcase-${category.slug}`}
                  className="text-2xl font-bold text-slate-900"
                >
                  {category.name}
                </h2>
                {category.description && (
                  <p className="text-sm text-slate-500 mt-1 line-clamp-1">
                    {category.description}
                  </p>
                )}
              </div>
              <Link
                href={`/categories/${category.slug}`}
                className="text-sm font-semibold text-blue-600 hover:underline shrink-0"
              >
                View all →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {items.map((product, idx) => (
                <DealCard
                  key={product.id}
                  product={product}
                  cardAttributes={getCardAttributes(data.categories, category.slug)}
                  pageType={`home_category_${category.slug}`}
                  position={idx + 1}
                />
              ))}
            </div>
          </section>
        ))}

        <StoresSection
          brands={data.brands.slice(0, 12)}
          title="Popular Stores"
        />

        <HowItWorksSection />

        <BlogSection posts={data.featuredPosts} title="Latest Guides & Reviews" />
      </div>
    </>
  );
}
