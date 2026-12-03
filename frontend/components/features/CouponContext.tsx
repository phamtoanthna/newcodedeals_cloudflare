'use client';

import React, { createContext, useContext, useState } from 'react';
import type { Coupon } from '@/lib/schemas';

interface CouponContextValue {
  activeCoupon: Coupon | null;
  openCouponModal: (coupon: Coupon) => void;
  closeCouponModal: () => void;
}

const CouponContext = createContext<CouponContextValue | undefined>(undefined);

export function CouponProvider({ children }: { children: React.ReactNode }) {
  const [activeCoupon, setActiveCoupon] = useState<Coupon | null>(null);

  return (
    <CouponContext.Provider
      value={{
        activeCoupon,
        openCouponModal: (coupon) => setActiveCoupon(coupon),
        closeCouponModal: () => setActiveCoupon(null),
      }}
    >
      {children}
    </CouponContext.Provider>
  );
}

export function useCouponModal() {
  const ctx = useContext(CouponContext);
  if (!ctx) {
    throw new Error('useCouponModal must be used within CouponProvider');
  }
  return ctx;
}
