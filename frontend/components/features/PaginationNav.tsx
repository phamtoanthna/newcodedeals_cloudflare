import React from 'react';
import Link from 'next/link';
import { buttonClasses } from '@/components/ui';

export interface PaginationNavProps {
  basePath: string;
  currentPage: number;
  totalPages: number;
}

export function PaginationNav({ basePath, currentPage, totalPages }: PaginationNavProps) {
  if (totalPages <= 1) return null;

  const pageHref = (page: number) => (page <= 1 ? basePath : `${basePath}?page=${page}`);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-2 pt-6">
      {currentPage > 1 && (
        <Link
          href={pageHref(currentPage - 1)}
          className={buttonClasses({ variant: 'outline', size: 'sm' })}
        >
          ← Previous
        </Link>
      )}
      <span className="px-3 text-sm font-medium text-slate-600">
        Page {currentPage} of {totalPages}
      </span>
      {currentPage < totalPages && (
        <Link
          href={pageHref(currentPage + 1)}
          className={buttonClasses({ variant: 'outline', size: 'sm' })}
        >
          Next →
        </Link>
      )}
    </nav>
  );
}
