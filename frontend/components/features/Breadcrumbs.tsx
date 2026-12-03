import React from 'react';
import Link from 'next/link';
import { JsonLdScript } from '@/components/ui';
import { buildBreadcrumbJsonLd, type BreadcrumbEntry } from '@/lib/seo';

export interface BreadcrumbsProps {
  items: BreadcrumbEntry[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  if (items.length === 0) return null;
  const jsonLd = buildBreadcrumbJsonLd(items);

  return (
    <>
      <JsonLdScript data={jsonLd} />
      <nav aria-label="Breadcrumb" className="mb-5 text-xs sm:text-sm text-slate-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <li key={item.path} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-slate-400">
                    /
                  </span>
                )}
                {isLast ? (
                  <span aria-current="page" className="font-semibold text-slate-800 truncate max-w-[260px]">
                    {item.name}
                  </span>
                ) : (
                  <Link href={item.path} className="hover:text-blue-600 transition-colors">
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
