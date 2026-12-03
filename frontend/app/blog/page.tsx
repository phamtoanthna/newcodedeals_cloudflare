import React from 'react';
import { siteConfig } from '@/config/site';
import { getPublishedPosts } from '@/lib/data';
import { buildCollectionPageJsonLd, generateRouteMetadata } from '@/lib/seo';
import { JsonLdScript } from '@/components/ui';
import { AffiliateDisclosure, BlogSection, Breadcrumbs } from '@/components/features';


export const metadata = generateRouteMetadata({
  title: siteConfig.sections.blogTitle,
  description: `Read product overviews and buying guides published on ${siteConfig.brand.name}.`,
  path: '/blog',
});

export default async function BlogPage() {
  const posts = await getPublishedPosts();

  const jsonLd = buildCollectionPageJsonLd({
    title: siteConfig.sections.blogTitle,
    description: `Product overviews and buying guides on ${siteConfig.brand.name}`,
    path: '/blog',
    items: posts.map((p) => ({
      name: p.title,
      path: `/review/${p.slug}`,
      image: p.image,
    })),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <JsonLdScript data={jsonLd} />
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Guides', path: '/blog' },
        ]}
      />

      <header className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {siteConfig.sections.blogTitle}
        </h1>
        <p className="text-base text-slate-600 max-w-2xl">
          Overview guides and specification summaries. {siteConfig.labels.priceDisclaimer}
        </p>
      </header>

      <AffiliateDisclosure />

      {posts.length > 0 ? (
        <BlogSection posts={posts} title="Published Guides" showViewAll={false} />
      ) : (
        <p className="text-slate-600">No published guides are currently available.</p>
      )}
    </div>
  );
}
