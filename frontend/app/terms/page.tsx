import React from 'react';
import { siteConfig } from '@/config/site';
import { generateRouteMetadata } from '@/lib/seo';
import { Breadcrumbs } from '@/components/features';

export const metadata = generateRouteMetadata({
  title: 'Terms of Use',
  description: `Terms of use and third-party merchant disclaimer for ${siteConfig.brand.name}.`,
  path: '/terms',
});

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Terms of Use', path: '/terms' },
        ]}
      />

      <article className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-10 space-y-5">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Terms of Use</h1>
        <p className="text-slate-700 leading-relaxed">
          {siteConfig.brand.name} is an informational directory linking to third-party merchant stores. We do not sell products directly, process payments, or fulfill orders.
        </p>
        <p className="text-slate-700 leading-relaxed">
          {siteConfig.labels.priceDisclaimer} All trademarks, product names, and brand logos belong to their respective owners.
        </p>
      </article>
    </div>
  );
}
