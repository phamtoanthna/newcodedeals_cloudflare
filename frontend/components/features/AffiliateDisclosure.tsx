import React from 'react';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { cn } from '@/lib';

export interface AffiliateDisclosureProps {
  variant?: 'compact' | 'full';
  className?: string;
}

export function AffiliateDisclosure({
  variant = 'compact',
  className,
}: AffiliateDisclosureProps) {
  const text = variant === 'full' ? siteConfig.disclosures.full : siteConfig.disclosures.compact;

  return (
    <div
      className={cn(
        'text-xs leading-relaxed text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5',
        className
      )}
    >
      <span>{text} </span>
      <Link href="/about" className="text-blue-700 hover:underline font-medium">
        Learn more
      </Link>
      <span className="mx-1.5 text-slate-400">•</span>
      <span>{siteConfig.labels.priceDisclaimer}</span>
    </div>
  );
}
