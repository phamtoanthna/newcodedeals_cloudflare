import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { siteConfig } from '@/config/site';
import {
  getCategoryBySlug,
  getPublishedCategories,
  getPublishedCoupons,
  getPublishedProducts,
} from '@/lib/data';
import { buildCollectionPageJsonLd, generateRouteMetadata } from '@/lib/seo';
import { stripClientAffiliateLinks, stripClientCouponLinks } from '../../_helpers';
import { JsonLdScript, StickyActionBar, buttonClasses } from '@/components/ui';
import {
  AffiliateDisclosure,
  Breadcrumbs,
  CategoryExplorer,
  ComparisonTable,
  CouponsSection,
  FaqList,
  ItemListTracker,
  QuickFinder,
} from '@/components/features';


export async function generateStaticParams() {
  const categories = await getPublishedCategories();
  const params = categories.map((cat) => ({ slug: cat.slug })); return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const category = await getCategoryBySlug(params.slug);
  if (!category) {
    return generateRouteMetadata({
      title: 'Category Not Found',
      path: `/categories/${params.slug}`,
      noindex: true,
    });
  }

  return generateRouteMetadata({
    title: `${category.name}: Compare Models & Merchant Deals`,
    description:
      category.description ||
      `Compare listed ${category.name} specifications, merchant prices, and promo codes. ${siteConfig.labels.priceDisclaimer}`,
    path: `/categories/${category.slug}`,
    ogImage: category.image,
    noindex: category.noindex,
  });
}

export default async function CategoryDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const category = await getCategoryBySlug(params.slug);
  if (!category) {
    notFound();
  }

  const [products, coupons] = await Promise.all([
    getPublishedProducts({ categorySlug: category.slug }),
    getPublishedCoupons({ categorySlug: category.slug }),
  ]);

  if (products.length === 0 && coupons.length === 0) {
    notFound();
  }

  const jsonLd = buildCollectionPageJsonLd({
    title: category.name,
    description: category.description || siteConfig.seo.defaultDescription,
    path: `/categories/${category.slug}`,
    items: products.map((p) => ({
      name: p.name,
      path: `/product/${p.slug}`,
      image: p.image,
    })),
  });

  const leadProduct = products[0];

  const safeProducts = stripClientAffiliateLinks(products);
  const safeCoupons = stripClientCouponLinks(coupons);

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-24 md:pb-12 space-y-10">
        <JsonLdScript data={jsonLd} />
        <ItemListTracker
          pageType="category"
          categorySlug={category.slug}
          count={products.length}
        />

        <div>
          <Breadcrumbs
            items={[
              { name: 'Home', path: '/' },
              { name: 'Categories', path: '/categories' },
              { name: category.name, path: `/categories/${category.slug}` },
            ]}
          />

          <header className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {category.name}
            </h1>
            {category.description && (
              <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
                {category.description}
              </p>
            )}
          </header>
        </div>

        <AffiliateDisclosure />

        {safeProducts.length >= 2 && <QuickFinder category={category} products={safeProducts} />}

        {safeProducts.length > 0 && (
          <CategoryExplorer
            category={category}
            products={safeProducts}
            pageType="category_explorer"
          />
        )}

        {safeProducts.length >= 2 && (
          <ComparisonTable category={category} products={safeProducts} pageType="category_table" />
        )}

        {safeCoupons.length > 0 && (
          <CouponsSection
            coupons={safeCoupons}
            title={`${category.name} Coupons & Promo Codes`}
            showViewAll={false}
            pageType="category_coupons"
          />
        )}

        {category.disclaimers && category.disclaimers.length > 0 && (
          <aside className="bg-amber-50/70 border border-amber-200 rounded-[var(--radius-card)] p-5 space-y-2">
            <h2 className="text-sm font-bold text-amber-900 uppercase tracking-wide">
              Category Notes
            </h2>
            <ul className="list-disc pl-5 text-sm text-amber-900/90 space-y-1">
              {category.disclaimers.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </aside>
        )}

        <FaqList faqs={category.faqs ?? []} title={`${category.name} FAQs`} />
      </div>

      {leadProduct && (
        <StickyActionBar>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">{category.name}</div>
            <div className="text-[11px] text-slate-500">
              {products.length} {products.length === 1 ? 'listing' : 'listings'} available
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {products.length >= 2 && (
              <a
                href="#comparison-table-heading"
                className={buttonClasses({ variant: 'outline', size: 'sm' })}
              >
                Compare Specs
              </a>
            )}
            <Link
              href={`/product/${leadProduct.slug}`}
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Top Listing
            </Link>
          </div>
        </StickyActionBar>
      )}
    </>
  );
}
