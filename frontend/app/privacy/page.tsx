import React from 'react';
import { siteConfig } from '@/config/site';
import { generateRouteMetadata } from '@/lib/seo';
import { Breadcrumbs } from '@/components/features';

export const metadata = generateRouteMetadata({
  title: 'Privacy Policy',
  description: `Privacy policy and analytics disclosure for ${siteConfig.brand.name}.`,
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Privacy Policy', path: '/privacy' },
        ]}
      />

      <article className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-10 space-y-5">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Privacy Policy</h1>
        <p className="text-slate-700 leading-relaxed">
          {siteConfig.brand.name} does not require user accounts to browse listed coupons or product information. We use Google Tag Manager and Google Analytics to measure aggregate page traffic and outbound link clicks.
        </p>
        <p className="text-slate-700 leading-relaxed">
          When you follow an outbound link to a merchant website, affiliate tracking cookies or URL parameters may be set by the merchant or affiliate network to credit qualifying purchases. Please review the destination merchant&apos;s privacy policy before submitting personal or payment details.
        </p>
        <p className="text-slate-700 leading-relaxed">
          For privacy questions, email{' '}
          <a href={`mailto:${siteConfig.brand.privacyEmail}`} className="text-blue-600 font-semibold hover:underline">
            {siteConfig.brand.privacyEmail}
          </a>
          .
        </p>
      </article>
    </div>
  );
}
