import React from 'react';
import { siteConfig } from '@/config/site';

export function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="bg-white border border-slate-200 rounded-[var(--radius-card)] p-6 sm:p-8"
    >
      <div className="text-center max-w-2xl mx-auto mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
          {siteConfig.sections.howItWorksEyebrow}
        </span>
        <h2 id="how-it-works-heading" className="text-2xl font-bold text-slate-900 mt-1">
          {siteConfig.sections.howItWorksTitle}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {siteConfig.sections.howItWorksSteps.map((item) => (
          <div key={item.step} className="bg-slate-50 border border-slate-200/80 rounded-xl p-5">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center mb-3">
              {item.step}
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">{item.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
