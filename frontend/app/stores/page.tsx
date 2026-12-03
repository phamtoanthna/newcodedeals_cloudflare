import React from 'react';
import { siteConfig } from '@/config/site';
import { getPublishedBrands } from '@/lib/data';
import { buildCollectionPageJsonLd, generateRouteMetadata } from '@/lib/seo';
import { JsonLdScript } from '@/components/ui';
import { AffiliateDisclosure, Breadcrumbs, StoresSection } from '@/components/features';

export const metadata = generateRouteMetadata({
  title: siteConfig.sections.storesTitle,
  description: siteConfig.sections.storesSubtitle,
  path: '/stores',
});

export default async function StoresPage() {
  const brands = await getPublishedBrands();
  const jsonLd = buildCollectionPageJsonLd({
    title: siteConfig.sections.storesTitle,
    description: siteConfig.sections.storesSubtitle,
    path: '/stores',
    items: brands.map((b) => ({ name: b.name, path: `/store/${b.slug}`, image: b.logo })),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <JsonLdScript data={jsonLd} />
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Stores', path: '/stores' }]} />
      <header className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {siteConfig.sections.storesTitle} ({brands.length})
        </h1>
        <p className="text-base text-slate-600 max-w-2xl">{siteConfig.sections.storesSubtitle}</p>
      </header>
      <AffiliateDisclosure />
      <StoresSection brands={brands} title="Listed Partner Stores" showViewAll={false} />
    </div>
  );
}
