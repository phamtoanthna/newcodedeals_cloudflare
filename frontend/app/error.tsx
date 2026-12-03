'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Button, buttonClasses } from '@/components/ui';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[App Error Boundary]', error);
  }, [error]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-red-50 text-red-600 font-bold text-xl">
        !
      </div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
        Something went wrong
      </h1>
      <p className="text-sm sm:text-base text-slate-600">
        We encountered an unexpected error loading this page. Please try again or return to the homepage.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button type="button" variant="primary" onClick={() => reset()}>
          Try Again
        </Button>
        <Link href="/" className={buttonClasses({ variant: 'outline' })}>
          Return Home
        </Link>
      </div>
    </div>
  );
}
