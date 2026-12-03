export const siteConfig = {
  env: {
    siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || 'https://newcodedeals-cf-frontend-test.workers.dev').replace(/\/+$/, ''),
    gtmId: process.env.NEXT_PUBLIC_GTM_ID || 'GTM-5WTWLM7D',
    publicIndexing: process.env.PUBLIC_INDEXING === 'true',
    goRedirectMode: process.env.GO_REDIRECT_MODE || 'static',
  },
  brand: {
    name: 'NewCodeDeals',
    logoPath: '/logo.png',
    defaultOgImage: '/logo.png',
    tagline: 'Coupons, Specs & Deals',
    supportEmail: 'support@newcodedeals.com',
    privacyEmail: 'privacy@newcodedeals.com',
  },
  verifications: {
    admitad: '5c5a5bdf55',
    impact: '49cb7fbb-f880-4972-9e96-edf5ed8f4e3f',
  },
  seo: {
    titleTemplate: '%s | NewCodeDeals',
    defaultTitle: 'NewCodeDeals: Product Comparisons, Merchant Deals & Promo Codes',
    defaultDescription:
      'Compare product listings, specifications, and merchant promo codes. Prices and offers can change; check the merchant before buying.',
    locale: 'en_US',
    twitterCard: 'summary_large_image' as const,
  },
  nav: [
    { label: 'Home', href: '/' },
    { label: 'Coupons', href: '/search', badge: 'DEALS' },
    { label: 'Deals', href: '/products' },
    { label: 'Stores', href: '/stores' },
    { label: 'Categories', href: '/categories' },
    { label: 'Blog', href: '/blog' },
  ] as Array<{ label: string; href: string; badge?: string }>,
  hero: {
    headingPrefix: 'Compare Product Listings &',
    headingHighlight: 'Merchant Promo Codes & Deals',
    subtitlePrefix: 'Browse listed promo codes and product offers across',
    subtitleSuffix: 'partner stores. Prices and offers can change; check the merchant before buying.',
    searchPlaceholder: 'Search by store, brand, or promo code...',
    featuredBrandsLabel: 'Featured Brands:',
    highlights: [
      { title: 'Listed Stores', subtitle: 'Direct merchant links' },
      { title: 'Structured Comparison', subtitle: 'Category-driven specs' },
      { title: 'Transparent Disclosure', subtitle: 'Confirm terms at checkout' },
    ],
  },
  labels: {
    getCode: 'Get Code',
    getDeal: 'Get Deal',
    getDealAtPrefix: 'Get Deal at',
    copyCode: 'Copy Code',
    copiedCode: 'Copied',
    goToMerchantPrefix: 'Go to',
    checkMerchant: 'Check Merchant',
    checkPrice: 'Check Price',
    viewAllDeals: 'View All Products',
    viewAllCoupons: 'See All Coupons',
    viewAllStores: 'All Stores',
    notSpecified: 'Not listed',
    notYetTested: 'Not yet tested',
    lastTestedPrefix: 'Last tested on',
    priceCheckedPrefix: 'Price checked on',
    linkAppliedNote: 'Discount applied via link – confirm at checkout',
    priceDisclaimer: 'Prices and offers can change; check the merchant before buying.',
    nonHandsOnNotice:
      'This article is based on manufacturer information and public specifications. We have not tested this product.',
    searchButton: 'Search',
  },
  disclosures: {
    compact:
      'Affiliate Disclosure: We may earn a commission when you purchase through merchant links on this page, at no extra cost to you.',
    full:
      'Affiliate & Advertising Disclosure: NewCodeDeals is a free, independent coupon and deal directory supported by readers. When you click outbound merchant links and complete a purchase, we may earn an affiliate commission at no extra cost to you. Prices and offers can change; check the merchant before buying.',
  },
  sections: {
    dealsTitle: 'Hot Deals',
    dealsSubtitle: 'Current merchant-listed offers with transparent pricing and outbound links.',
    couponsTitle: 'Top Coupons Today',
    storesTitle: 'Popular Stores',
    storesSubtitle: 'Browse listed discount codes and product offers by merchant store.',
    blogTitle: 'Latest Guides & Reviews',
    categoriesTitle: 'Browse by Category',
    categoriesSubtitle: 'Explore product comparisons and listed merchant offers organized by category.',
    howItWorksEyebrow: 'How It Works',
    howItWorksTitle: 'How It Works',
    howItWorksSteps: [
      {
        step: '1',
        title: 'Browse Listings',
        description: 'Filter products and merchant coupons by brand or category.',
      },
      {
        step: '2',
        title: 'Visit Merchant Store',
        description: 'Copy any listed code or follow the outbound link to open the merchant page.',
      },
      {
        step: '3',
        title: 'Confirm at Checkout',
        description: 'Confirm final pricing, specifications, and discount eligibility directly at checkout.',
      },
    ],
  },
  footer: {
    aboutSummary:
      'Independent product comparison and merchant coupon directory. Prices and offers can change; check the merchant before buying.',
    searchPromptTitle: 'Search Offers',
    searchPromptDescription: 'Find listed promo codes and product offers across our merchant directory.',
    searchPlaceholder: 'Search brand or keyword...',
    directoryLabel: 'Reader-Supported Affiliate Directory',
  },
} as const;
