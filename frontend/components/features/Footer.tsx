import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { SearchForm } from './SearchForm';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-800">
          <div className="md:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg overflow-hidden bg-white p-0.5 flex items-center justify-center">
                <Image
                  src={siteConfig.brand.logoPath}
                  alt={siteConfig.brand.name}
                  width={36}
                  height={36}
                  className="w-full h-full object-contain p-0.5"
                />
              </div>
              <span className="text-lg font-extrabold text-white">{siteConfig.brand.name}</span>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed">
              {siteConfig.footer.aboutSummary}
            </p>
            <p className="text-xs text-slate-500">{siteConfig.disclosures.compact}</p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">Directory</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/categories" className="hover:text-white transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-white transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/stores" className="hover:text-white transition-colors">
                  Stores Directory
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white transition-colors">
                  Buying Guides
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">Company</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About & Disclosure
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">
              {siteConfig.footer.searchPromptTitle}
            </h2>
            <p className="text-sm text-slate-400">{siteConfig.footer.searchPromptDescription}</p>
            <SearchForm compact placeholder={siteConfig.footer.searchPlaceholder} />
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            © {currentYear} {siteConfig.brand.name}. All rights reserved.
          </p>
          <p>{siteConfig.footer.directoryLabel}</p>
        </div>
      </div>
    </footer>
  );
}
