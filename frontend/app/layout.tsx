import React from 'react';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import { siteConfig } from '@/config/site';
import { getHomePageData } from '@/lib/data';
import { buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo';
import { JsonLdScript } from '@/components/ui';
import {
  CouponModal,
  CouponProvider,
  Footer,
  Header,
  type HeaderSuggestionItem,
} from '@/components/features';
import '@/components/global.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563eb',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.env.siteUrl),
  title: {
    default: siteConfig.seo.defaultTitle,
    template: siteConfig.seo.titleTemplate,
  },
  description: siteConfig.seo.defaultDescription,
  icons: {
    icon: siteConfig.brand.logoPath,
    shortcut: siteConfig.brand.logoPath,
    apple: siteConfig.brand.logoPath,
  },
  other: {
    'verify-admitad': siteConfig.verifications.admitad,
    'impact-site-verification': siteConfig.verifications.impact,
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const gtmId = siteConfig.env.gtmId;
  const homeData = await getHomePageData();

  const headerCategories = homeData.categories.map((c) => ({
    name: c.name,
    slug: c.slug,
    productCount: c.productCount,
  }));

  const headerSuggestions: HeaderSuggestionItem[] = [
    ...homeData.brands.map((b) => ({
      label: b.name,
      href: `/store/${b.slug}`,
      type: 'Brand' as const,
    })),
    ...homeData.categories.map((c) => ({
      label: c.name,
      href: `/categories/${c.slug}`,
      type: 'Category' as const,
    })),
    ...homeData.allProducts.slice(0, 30).map((p) => ({
      label: p.name,
      href: `/product/${p.slug}`,
      type: 'Product' as const,
    })),
  ];

  return (
    <html lang="en" className={inter.variable}>
      <head>
        <JsonLdScript data={buildOrganizationJsonLd()} />
        <JsonLdScript data={buildWebSiteJsonLd()} />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--color-surface)] text-slate-900 antialiased font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:font-semibold"
        >
          Skip to main content
        </a>

        {gtmId && (
          <>
            <Script
              id="gtm-loader"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
              }}
            />
            <noscript>
              <iframe
                src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
                height="0"
                width="0"
                style={{ display: 'none', visibility: 'hidden' }}
                title="Google Tag Manager"
              />
            </noscript>
          </>
        )}

        <CouponProvider>
          <Header categories={headerCategories} suggestions={headerSuggestions} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <CouponModal />
        </CouponProvider>
      </body>
    </html>
  );
}
