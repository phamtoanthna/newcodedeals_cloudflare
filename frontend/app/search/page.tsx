'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/features';

interface SearchIndexEntry {
  label: string;
  href: string;
  type: 'Brand' | 'Category' | 'Product';
}

export default function StaticSearchPage() {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchIndexEntry[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q') || '';
    setQuery(q);
    fetch('/search-index.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setItems(data);
      })
      .catch(() => {});
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 24);
    return items.filter((i) => i.label.toLowerCase().includes(q)).slice(0, 40);
  }, [items, query]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Search', path: '/search' }]} />

      <header className="space-y-4">
        <h1 className="text-3xl font-extrabold text-slate-900">Search Offers & Stores</h1>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search brands, categories, or products..."
          className="w-full max-w-xl px-4 py-3 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.map((item) => (
          <Link
            key={`${item.type}-${item.href}`}
            href={item.href}
            className="p-4 bg-white border border-slate-200 rounded-xl hover:border-blue-400 transition-colors"
          >
            <span className="text-[11px] font-bold uppercase text-blue-600">{item.type}</span>
            <div className="text-sm font-bold text-slate-900 mt-1">{item.label}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
