'use client';

import React, { useMemo, useState } from 'react';
import type { Category, Product, ProductFilterRule } from '@/lib/schemas';
import {
  buildQuickFinderQuestions,
  getCardAttributes,
  matchesAllRules,
  trackEvent,
} from '@/lib';
import { Button } from '@/components/ui';
import { DealCard } from './DealCard';

export interface QuickFinderProps {
  category: Category;
  products: readonly Product[];
}

export function QuickFinder({ category, products }: QuickFinderProps) {
  const questions = useMemo(
    () => buildQuickFinderQuestions(category, products),
    [category, products]
  );

  const cardAttrs = useMemo(() => getCardAttributes(category), [category]);
  const [step, setStep] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string[]>>({});
  const [completed, setCompleted] = useState(false);

  if (questions.length === 0) return null;

  const activeRules: ProductFilterRule[] = [];
  for (const q of questions) {
    const picked = selectedOptions[q.id] ?? [];
    for (const optId of picked) {
      const opt = q.options.find((o: { id: string }) => o.id === optId);
      if (opt) activeRules.push(...opt.filters);
    }
  }

  const matchedProducts = products.filter((p) => matchesAllRules(p, activeRules));
  const currentQuestion = questions[step];

  const selectOption = (questionId: string, optionId: string, isMultiple: boolean) => {
    setSelectedOptions((prev) => {
      const existing = prev[questionId] ?? [];
      if (!isMultiple) {
        return { ...prev, [questionId]: [optionId] };
      }
      const next = existing.includes(optionId)
        ? existing.filter((id) => id !== optionId)
        : [...existing, optionId];
      return { ...prev, [questionId]: next };
    });
  };

  const handleNext = () => {
    if (step + 1 < questions.length) {
      setStep((s) => s + 1);
    } else {
      setCompleted(true);
      trackEvent('finder_complete', {
        category: category.slug,
        page_type: 'quick_finder',
        results_count: matchedProducts.length,
      });
    }
  };

  const handleReset = () => {
    setStep(0);
    setSelectedOptions({});
    setCompleted(false);
  };

  return (
    <section
      aria-labelledby="quick-finder-heading"
      className="bg-blue-50/70 border border-blue-200 rounded-[var(--radius-card)] p-5 sm:p-7"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Interactive Match Tool
          </span>
          <h2 id="quick-finder-heading" className="text-xl font-bold text-slate-900">
            {category.name} Finder
          </h2>
        </div>
        <span className="text-xs font-semibold text-slate-600 bg-white px-3 py-1 rounded-full border border-blue-200">
          {matchedProducts.length} matching {matchedProducts.length === 1 ? 'listing' : 'listings'}
        </span>
      </div>

      {!completed && currentQuestion ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className={`h-1.5 flex-1 rounded-full ${
                  idx <= step ? 'bg-blue-600' : 'bg-blue-200'
                }`}
              />
            ))}
          </div>

          <h3 className="text-base sm:text-lg font-semibold text-slate-900">
            Step {step + 1} of {questions.length}: {currentQuestion.label}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {currentQuestion.options.map((opt: { id: string; label: string; description?: string }) => {
              const isSelected = (selectedOptions[currentQuestion.id] ?? []).includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    selectOption(currentQuestion.id, opt.id, currentQuestion.type === 'multiple')
                  }
                  className={`text-left p-4 rounded-xl border transition-all min-h-[48px] cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <div className="font-semibold text-sm">{opt.label}</div>
                  {opt.description && (
                    <div
                      className={`text-xs mt-1 ${
                        isSelected ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {opt.description}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              {step > 0 && (
                <Button type="button" variant="outline" size="md" onClick={() => setStep((s) => s - 1)}>
                  Back
                </Button>
              )}
              <Button type="button" variant="ghost" size="md" onClick={handleReset}>
                Reset
              </Button>
            </div>
            <Button type="button" variant="primary" size="md" onClick={handleNext}>
              {step + 1 < questions.length ? 'Next Step' : `Show ${matchedProducts.length} Matches`}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-700 font-medium">
              Showing {matchedProducts.length} {matchedProducts.length === 1 ? 'model' : 'models'} matching your selections:
            </p>
            <Button type="button" variant="outline" size="sm" onClick={handleReset}>
              Start Over
            </Button>
          </div>

          {matchedProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {matchedProducts.slice(0, 6).map((p, idx) => (
                <DealCard
                  key={p.id}
                  product={p}
                  cardAttributes={cardAttrs}
                  pageType="quick_finder_result"
                  position={idx + 1}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
              <p className="text-sm text-slate-600">
                No listings match all selected filters at once.
              </p>
              <Button type="button" variant="primary" size="sm" onClick={handleReset}>
                Clear Selections
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
