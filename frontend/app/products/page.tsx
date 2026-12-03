import React from 'react';
import { siteConfig } from '@/config/site';
import { getPublishedCategories, getPublishedProducts } from '@/lib/data';
import { buildCollectionPageJsonLd, generateRouteMetadata } from '@/lib/seo';
import { getCardAttributes } from '../_helpers';
import { JsonLdScript } from '@/components/ui';
import { AffiliateDisclosure, Breadcrumbs, DealCard, ItemListTracker } from '@/components/features';

export const metadata = generateRouteMetadata({
  title: 'All Listed Product Deals',
  description: `Browse all published product deals on ${siteConfig.brand.name}. ${siteConfig.labels.priceDisclaimer}`,
  path: '/products',
});

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([
    getPublishedProducts(),
    getPublishedCategories(),
  ]);

  const jsonLd = buildCollectionPageJsonLd({
    title: 'All Listed Product Deals',
    description: siteConfig.sections.dealsSubtitle,
    path: '/products',
    items: products.map((p) => ({ name: p.name, path: `/product/${p.slug}`, image: p.image })),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <JsonLdScript data={jsonLd} />
      <ItemListTracker pageType="products_index" count={products.length} />
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }]} />
      <header className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          All Listed Product Deals ({products.length})
        </h1>
        <p className="text-base text-slate-600 max-w-2xl">{siteConfig.sections.dealsSubtitle}</p>
      </header>
      <AffiliateDisclosure />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {products.map((product, idx) => (
          <DealCard
            key={product.id}
            product={product}
            cardAttributes={getCardAttributes(categories, product.categorySlug)}
            pageType="products_index"
            position={idx + 1}
            priorityImage={idx < 4}
          />
        ))}
      </div>
    </div>
  );
}
