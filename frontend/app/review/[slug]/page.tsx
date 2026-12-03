import React from 'react';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { getPostBySlug, getPublishedPosts } from '@/lib/data';
import { buildArticleJsonLd, generateRouteMetadata } from '@/lib/seo';
import { formatDisplayDate, stripHtmlTags } from '@/lib';
import { JsonLdScript, buttonClasses } from '@/components/ui';
import {
  AffiliateDisclosure,
  AffiliateLink,
  Breadcrumbs,
  CouponsSection,
  FaqList,
} from '@/components/features';


export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  const params = posts.map((p) => ({ slug: p.slug })); return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const data = await getPostBySlug(params.slug);
  if (!data) {
    return generateRouteMetadata({
      title: 'Guide Not Found',
      path: `/review/${params.slug}`,
      noindex: true,
    });
  }

  const { post } = data;
  const excerpt = stripHtmlTags(post.content).slice(0, 155);

  return generateRouteMetadata({
    title: post.title,
    description: excerpt || siteConfig.seo.defaultDescription,
    path: `/review/${post.slug}`,
    ogImage: post.image,
    type: 'article',
    noindex: post.noindex,
    publishedTime: post.datePublished,
    modifiedTime: post.dateModified,
  });
}

export default async function ReviewArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const data = await getPostBySlug(params.slug);
  if (!data) {
    notFound();
  }

  const { post, relatedCoupons } = data;
  const published = formatDisplayDate(post.datePublished);
  const articleJsonLd = buildArticleJsonLd(post, `/review/${post.slug}`);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      <JsonLdScript data={articleJsonLd} />
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Guides', path: '/blog' },
          { name: post.title, path: `/review/${post.slug}` },
        ]}
      />

      <article className="bg-white border border-slate-200 rounded-[var(--radius-card)] overflow-hidden shadow-sm">
        <div className="relative aspect-[16/9] w-full bg-slate-100">
          <Image
            src={post.image}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 896px) 100vw, 896px"
            className="object-cover"
          />
        </div>

        <div className="p-6 sm:p-10 space-y-6">
          <header className="space-y-3 border-b border-slate-200 pb-6">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-500">
              <span>By {post.author}</span>
              {published && <span>• Published {published}</span>}
              {post.sourceUrl && (
                <a
                  href={post.sourceUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-blue-600 hover:underline font-medium"
                >
                  • Source reference
                </a>
              )}
            </div>
          </header>

          {!post.handsOn && (
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-700">
              <strong>Editorial Disclosure:</strong> {siteConfig.labels.nonHandsOnNotice}
            </div>
          )}

          <AffiliateDisclosure variant="compact" />

          {post.content && (
            <div
              className="prose prose-slate max-w-none prose-headings:font-bold prose-a:text-blue-600"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />
          )}

          {post.affiliateLink && (
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-slate-600">{siteConfig.labels.priceDisclaimer}</p>
              <AffiliateLink
                type="post"
                itemId={post.id}
                itemName={post.title}
                pageType="article_detail"
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                {siteConfig.labels.checkMerchant}
              </AffiliateLink>
            </div>
          )}
        </div>
      </article>

      <FaqList faqs={post.faqs ?? []} />

      {relatedCoupons.length > 0 && (
        <CouponsSection
          coupons={relatedCoupons}
          title="Listed Merchant Coupons"
          showViewAll={true}
          pageType="article_detail"
        />
      )}
    </div>
  );
}
