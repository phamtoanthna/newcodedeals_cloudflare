import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import type { Post } from '@/lib/schemas';
import { formatDisplayDate, stripHtmlTags } from '@/lib';

export interface BlogSectionProps {
  posts: readonly Post[];
  title?: string;
  showViewAll?: boolean;
}

export function BlogSection({
  posts,
  title = siteConfig.sections.blogTitle,
  showViewAll = true,
}: BlogSectionProps) {
  if (!posts || posts.length === 0) return null;

  return (
    <section aria-labelledby="blog-section-heading" className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 id="blog-section-heading" className="text-2xl font-bold text-slate-900">
          {title}
        </h2>
        {showViewAll && (
          <Link href="/blog" className="text-sm font-semibold text-blue-600 hover:underline shrink-0">
            All Guides →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {posts.map((post) => {
          const excerpt = stripHtmlTags(post.content).slice(0, 140);
          const published = formatDisplayDate(post.datePublished);

          return (
            <article
              key={post.id}
              className="group flex flex-col bg-white border border-slate-200 rounded-[var(--radius-card)] overflow-hidden shadow-sm hover:shadow-md hover:border-blue-300 transition-all"
            >
              <Link
                href={`/review/${post.slug}`}
                className="block aspect-[16/9] bg-slate-50 overflow-hidden"
              >
                <Image
                  src={post.image}
                  alt={post.title}
                  width={640}
                  height={360}
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
              </Link>
              <div className="flex flex-col flex-1 p-5">
                <h3 className="text-base font-bold text-slate-900 line-clamp-2 mb-2">
                  <Link href={`/review/${post.slug}`} className="hover:text-blue-600 transition-colors">
                    {post.title}
                  </Link>
                </h3>
                {excerpt && (
                  <p className="text-sm text-slate-600 line-clamp-3 mb-4 flex-1">{excerpt}...</p>
                )}
                <div className="text-xs text-slate-500 flex items-center justify-between pt-3 border-t border-slate-100">
                  <span>By {post.author}</span>
                  {published && <span>{published}</span>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
