import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';
import type { FaqItem, Post, Product } from '@/lib/schemas';
import { cleanText, getSafeImageUrl, resolveCurrencyCode, stripHtmlTags, toValidIsoDate } from '@/lib';

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const cleaned = !pathOrUrl || pathOrUrl === '/' ? '/' : `/${pathOrUrl.replace(/^\/+|\/+$/g, '')}`;
  return cleaned === '/' ? siteConfig.env.siteUrl : `${siteConfig.env.siteUrl}${cleaned}`;
}

export function generateRouteMetadata(input: {
  title: string;
  description?: string;
  path: string;
  ogImage?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
}): Metadata {
  const title = cleanText(input.title) || siteConfig.seo.defaultTitle;
  const description = cleanText(input.description) || siteConfig.seo.defaultDescription;
  const canonical = toAbsoluteUrl(input.path);
  const ogImage = toAbsoluteUrl(getSafeImageUrl(input.ogImage, siteConfig.brand.defaultOgImage));
  const shouldIndex = siteConfig.env.publicIndexing && !input.noindex;

  return {
    title,
    description,
    alternates: { canonical },
    robots: shouldIndex ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: siteConfig.brand.name,
      locale: siteConfig.seo.locale,
      type: input.type ?? 'website',
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: siteConfig.seo.twitterCard,
      title,
      description,
      images: [ogImage],
    },
  };
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteConfig.brand.name,
    url: siteConfig.env.siteUrl,
    logo: toAbsoluteUrl(siteConfig.brand.logoPath),
  };
}

export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.brand.name,
    url: siteConfig.env.siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteConfig.env.siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbEntry[]) {
  if (items.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: cleanText(item.name),
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildCollectionPageJsonLd(input: {
  title: string;
  description: string;
  path: string;
  items: Array<{ name: string; path: string; image?: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: cleanText(input.title),
    description: cleanText(input.description),
    url: toAbsoluteUrl(input.path),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: input.items.length,
      itemListElement: input.items.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: cleanText(item.name),
        url: toAbsoluteUrl(item.path),
      })),
    },
  };
}

export function buildProductJsonLd(product: Product, path: string) {
  const isoCurrency = resolveCurrencyCode(product.currencyCode || product.currency);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: cleanText(product.name),
    description: cleanText(stripHtmlTags(product.description)),
    image: toAbsoluteUrl(product.image),
    url: toAbsoluteUrl(path),
    ...(product.brandName ? { brand: { '@type': 'Brand', name: cleanText(product.brandName) } } : {}),
    ...(product.price > 0
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: isoCurrency,
            price: product.price,
            availability: product.isActive
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            url: toAbsoluteUrl(path),
          },
        }
      : {}),
  };
}

export function buildArticleJsonLd(post: Post, path: string) {
  const datePublished = toValidIsoDate(post.datePublished);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: cleanText(post.title),
    description: stripHtmlTags(post.content).slice(0, 180),
    image: toAbsoluteUrl(post.image),
    url: toAbsoluteUrl(path),
    author: { '@type': 'Person', name: cleanText(post.author) || siteConfig.brand.name },
    publisher: {
      '@type': 'Organization',
      name: siteConfig.brand.name,
      logo: { '@type': 'ImageObject', url: toAbsoluteUrl(siteConfig.brand.logoPath) },
    },
    ...(datePublished ? { datePublished } : {}),
  };
}

export function buildFaqJsonLd(faqs: readonly FaqItem[]) {
  const valid = faqs.filter((f) => cleanText(f.question) && cleanText(f.answer));
  if (valid.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: valid.map((f) => ({
      '@type': 'Question',
      name: cleanText(f.question),
      acceptedAnswer: { '@type': 'Answer', text: cleanText(f.answer) },
    })),
  };
}
