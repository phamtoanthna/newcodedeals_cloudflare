import React from 'react';
import { siteConfig } from '@/config/site';
import { getHomePageData } from '@/lib/data';
import { generateRouteMetadata } from '@/lib/seo';
import { Breadcrumbs } from '@/components/features';


export const metadata = generateRouteMetadata({
  title: `About ${siteConfig.brand.name} & Affiliate Disclosure`,
  description: siteConfig.disclosures.full,
  path: '/about',
});

export default async function AboutPage() {
  const { stats } = await getHomePageData();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ]}
      />

      <article className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-10 space-y-5">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          About {siteConfig.brand.name}
        </h1>
        <p className="text-slate-700 leading-relaxed">
          {siteConfig.brand.name} organizes listed merchant promo codes, product specifications, and buying overviews across {stats.storeCount} partner stores and {stats.categoryCount} active product {stats.categoryCount === 1 ? 'category' : 'categories'}.
        </p>

        <section className="space-y-2 pt-2">
          <h2 className="text-xl font-bold text-slate-900">Affiliate Disclosure</h2>
          <p className="text-slate-700 leading-relaxed">{siteConfig.disclosures.full}</p>
        </section>

        <section className="space-y-2 pt-2">
          <h2 className="text-xl font-bold text-slate-900">Pricing & Specifications Notice</h2>
          <p className="text-slate-700 leading-relaxed">
            {siteConfig.labels.nonHandsOnNotice} {siteConfig.labels.priceDisclaimer}
          </p>
        </section>
      </article>
    </div>
  );
}
