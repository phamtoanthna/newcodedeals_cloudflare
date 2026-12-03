'use client';

import React, { useMemo, useState } from 'react';
import type { Category, Product, ProductFilterRule } from '@/lib/schemas';
import {
  computeFactualHighlights,
  generateDynamicFilters,
  getCardAttributes,
  matchesAllRules,
} from '@/lib';
import { BottomSheet, Button } from '@/components/ui';
import { DealCard } from './DealCard';

export interface CategoryExplorerProps {
  category: Category;
  products: readonly Product[];
  pageType?: string;
}

export function CategoryExplorer({
  category,
  products,
  pageType = 'category',
}: CategoryExplorerProps) {
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedUseCase, setSelectedUseCase] = useState<string>('all');
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const cardAttributes = useMemo(() => getCardAttributes(category), [category]);
  const dynamicFilters = useMemo(
    () => generateDynamicFilters(category, products),
    [category, products]
  );
  const highlightBadges = useMemo(
    () => computeFactualHighlights(category, products),
    [category, products]
  );

  // Distinct brands with >= 1 product in this category
  const brandOptions = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; count: number }>();
    for (const p of products) {
      if (!p.brandSlug) continue;
      const existing = map.get(p.brandSlug);
      if (existing) {
        existing.count++;
      } else {
        map.set(p.brandSlug, {
          slug: p.brandSlug,
          name: p.brandName || p.brandSlug,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  // Valid useCases that actually match >= 1 product
  const validUseCases = useMemo(() => {
    return category.useCases.filter((uc) =>
      products.some((p) => {
        if (p.useCaseIds?.includes(uc.id)) return true;
        return uc.filter ? matchesAllRules(p, [uc.filter]) : false;
      })
    );
  }, [category.useCases, products]);

  const activeSpecRules: ProductFilterRule[] = useMemo(() => {
    const rules: ProductFilterRule[] = [];
    for (const group of dynamicFilters) {
      const pickedId = selectedOptions[group.key];
      if (!pickedId) continue;
      const opt = group.options.find((o) => o.id === pickedId);
      if (opt) rules.push(opt.rule);
    }
    return rules;
  }, [dynamicFilters, selectedOptions]);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => {
      if (selectedBrand !== 'all' && p.brandSlug !== selectedBrand) return false;
      if (selectedUseCase !== 'all') {
        const uc = validUseCases.find((u) => u.id === selectedUseCase);
        const matchesUc =
          p.useCaseIds?.includes(selectedUseCase) ||
          (uc?.filter ? matchesAllRules(p, [uc.filter]) : false);
        if (!matchesUc) return false;
      }
      if (activeSpecRules.length > 0 && !matchesAllRules(p, activeSpecRules)) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    }

    return list;
  }, [products, selectedBrand, selectedUseCase, validUseCases, activeSpecRules, sortBy]);

  const hasActiveFilters =
    selectedBrand !== 'all' ||
    selectedUseCase !== 'all' ||
    Object.values(selectedOptions).some(Boolean);

  const resetAll = () => {
    setSelectedBrand('all');
    setSelectedUseCase('all');
    setSelectedOptions({});
    setSortBy('featured');
  };

  const renderFilterControls = () => (
    <div className="space-y-5">
      {brandOptions.length >= 2 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Stores & Brands
          </h3>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedBrand('all')}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                selectedBrand === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              All Brands ({products.length})
            </button>
            {brandOptions.map((b) => (
              <button
                key={b.slug}
                type="button"
                onClick={() => setSelectedBrand(b.slug)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  selectedBrand === b.slug
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{b.name}</span>
                <span className="text-xs opacity-80">{b.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {dynamicFilters.map((group) => (
        <div key={group.key}>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            {group.label}
          </h3>
          <div className="space-y-1.5">
            {group.options.map((opt) => {
              const active = selectedOptions[group.key] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setSelectedOptions((prev) => ({
                      ...prev,
                      [group.key]: active ? '' : opt.id,
                    }))
                  }
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="text-xs opacity-80">{opt.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {hasActiveFilters && (
        <Button type="button" variant="outline" size="sm" fullWidth onClick={resetAll}>
          Reset Filters
        </Button>
      )}
    </div>
  );

  const showSidebar = brandOptions.length >= 2 || dynamicFilters.length > 0;

  return (
    <div className="space-y-6">
      {validUseCases.length >= 2 && (
        <div aria-label="Best for use cases" className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedUseCase('all')}
            className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
              selectedUseCase === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400'
            }`}
          >
            All Use Cases
          </button>
          {validUseCases.map((uc) => (
            <button
              key={uc.id}
              type="button"
              onClick={() => setSelectedUseCase(uc.id)}
              title={uc.description}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                selectedUseCase === uc.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400'
              }`}
            >
              Best for: {uc.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <p className="text-sm font-semibold text-slate-700">
          Showing {filteredProducts.length} of {products.length}{' '}
          {products.length === 1 ? 'listing' : 'listings'}
        </p>

        <div className="flex items-center gap-2">
          {showSidebar && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobileFiltersOpen(true)}
            >
              Filter Specs
            </Button>
          )}
          <label htmlFor="explorer-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="explorer-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className={showSidebar ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : ''}>
        {showSidebar && (
          <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-[var(--radius-card)] p-5 sticky top-24">
            {renderFilterControls()}
          </aside>
        )}

        <div className={showSidebar ? 'lg:col-span-9' : ''}>
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredProducts.map((product, idx) => (
                <DealCard
                  key={product.id}
                  product={product}
                  cardAttributes={cardAttributes}
                  highlightBadges={highlightBadges.get(product.id)}
                  pageType={pageType}
                  position={idx + 1}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-8 text-center space-y-3">
              <p className="text-base font-semibold text-slate-800">
                No listings match the selected filters.
              </p>
              <Button type="button" variant="primary" size="md" onClick={resetAll}>
                Clear All Filters
              </Button>
            </div>
          )}
        </div>
      </div>

      {showSidebar && (
        <BottomSheet
          open={mobileFiltersOpen}
          onClose={() => setMobileFiltersOpen(false)}
          title={`Filter ${category.name}`}
        >
          <div className="space-y-6">
            {renderFilterControls()}
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => setMobileFiltersOpen(false)}
            >
              View {filteredProducts.length} Results
            </Button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
