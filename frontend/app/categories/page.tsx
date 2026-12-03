import React from 'react';
import { siteConfig } from '@/config/site';
import { getPublishedCategories } from '@/lib/data';
import { buildCollectionPageJsonLd, generateRouteMetadata } from '@/lib/seo';
import { JsonLdScript } from '@/components/ui';
import { AffiliateDisclosure, Breadcrumbs, CategorySection } from '@/components/features';


export const metadata = generateRouteMetadata({
  title: siteConfig.sections.categoriesTitle,
  description: siteConfig.sections.categoriesSubtitle,
  path: '/categories',
});

export default async function CategoriesPage() {
  const categories = await getPublishedCategories();

  const jsonLd = buildCollectionPageJsonLd({
    title: siteConfig.sections.categoriesTitle,
    description: siteConfig.sections.categoriesSubtitle,
    path: '/categories',
    items: categories.map((c) => ({
      name: c.name,
      path: `/categories/${c.slug}`,
      image: c.image,
    })),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <JsonLdScript data={jsonLd} />
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Categories', path: '/categories' },
        ]}
      />

      <header className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {siteConfig.sections.categoriesTitle}
        </h1>
        <p className="text-base text-slate-600 max-w-2xl">
          {siteConfig.sections.categoriesSubtitle}
        </p>
      </header>

      <AffiliateDisclosure />

      <CategorySection categories={categories} title="Active Categories" />
    </div>
  );
}
