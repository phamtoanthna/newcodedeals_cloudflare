import React from 'react';
import { siteConfig } from '@/config/site';
import { generateRouteMetadata } from '@/lib/seo';
import { Breadcrumbs } from '@/components/features';

export const metadata = generateRouteMetadata({
  title: `Contact ${siteConfig.brand.name}`,
  description: `Contact ${siteConfig.brand.name} regarding merchant partnerships or catalog corrections.`,
  path: '/contact',
});

export default function ContactPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ]}
      />

      <article className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-10 space-y-5">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Contact Us</h1>
        <p className="text-slate-700 leading-relaxed">
          Have a merchant partnership inquiry, coupon update, or specification correction? Reach our directory team directly by email.
        </p>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2 text-sm">
          <div>
            <span className="font-semibold text-slate-700">General & Support: </span>
            <a href={`mailto:${siteConfig.brand.supportEmail}`} className="text-blue-600 font-semibold hover:underline">
              {siteConfig.brand.supportEmail}
            </a>
          </div>
          <div>
            <span className="font-semibold text-slate-700">Privacy Inquiries: </span>
            <a href={`mailto:${siteConfig.brand.privacyEmail}`} className="text-blue-600 font-semibold hover:underline">
              {siteConfig.brand.privacyEmail}
            </a>
          </div>
        </div>
      </article>
    </div>
  );
}
