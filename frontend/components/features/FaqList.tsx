import React from 'react';
import type { FaqItem } from '@/lib/schemas';
import { JsonLdScript } from '@/components/ui';
import { buildFaqJsonLd } from '@/lib/seo';

export interface FaqListProps {
  faqs: readonly FaqItem[];
  title?: string;
}

export function FaqList({ faqs, title = 'Frequently Asked Questions' }: FaqListProps) {
  if (!faqs || faqs.length === 0) return null;
  const jsonLd = buildFaqJsonLd(faqs);

  return (
    <section aria-labelledby="faq-heading" className="mt-10 bg-white border border-slate-200 rounded-[var(--radius-card)] p-6">
      <JsonLdScript data={jsonLd} />
      <h2 id="faq-heading" className="text-xl font-bold text-slate-900 mb-4">
        {title}
      </h2>
      <div className="divide-y divide-slate-200">
        {faqs.map((faq, idx) => (
          <details key={idx} className="group py-3.5 first:pt-0 last:pb-0">
            <summary className="flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-slate-900 cursor-pointer list-none min-h-[40px]">
              <span>{faq.question}</span>
              <span
                aria-hidden="true"
                className="text-slate-400 group-open:rotate-180 transition-transform duration-150 shrink-0"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </summary>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
