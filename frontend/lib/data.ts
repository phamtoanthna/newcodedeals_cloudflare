import { neon } from '@neondatabase/serverless';
import rawCategoriesConfig from '@/config/categories.json';
import rawProductsConfig from '@/config/products.json';
import { siteConfig } from '@/config/site';
import {
  BrandSchema,
  CategorySchema,
  CouponSchema,
  PostSchema,
  ProductSchema,
  type Brand,
  type Category,
  type Coupon,
  type Post,
  type Product,
} from '@/lib/schemas';
import {
  applyBrandDiversity,
  buildOutboundUrl,
  cleanOptionalText,
  cleanText,
  dedupeProductsById,
  getSafeImageUrl,
  sanitizeRichHtml,
  stripHtmlTags,
  toValidIsoDate,
} from '@/lib';

export interface BrandWithCounts extends Brand {
  productCount: number;
  couponCount: number;
}

export interface CategoryWithCounts extends Category {
  productCount: number;
  couponCount: number;
  brandCount: number;
}

function getSql() {
  const conn = process.env.DATABASE_URL_READONLY || process.env.DATABASE_URL;
  return conn ? neon(conn) : null;
}

function toNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    const parsed = Number.parseFloat(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function isTodoName(text?: string | null): boolean {
  return Boolean(text && /^todo\b/i.test(text.trim()));
}

let cachedCatalogPromise: Promise<{
  categories: CategoryWithCounts[];
  brands: BrandWithCounts[];
  products: Product[];
  coupons: Coupon[];
  posts: Post[];
}> | null = null;

async function buildNormalizedCatalog() {
  const sql = getSql();
  const [dbCategories, dbBrands, dbProducts, dbCoupons, dbReviews] = sql
    ? await Promise.all([
        sql`SELECT id, name, slug, description, tags, image, is_active, homepage_priority, is_featured, noindex FROM categorys WHERE is_active = true`.catch(() => []),
        sql`SELECT id, name, slug, tags, website_link, is_featured, is_active, image, category_id FROM vender WHERE is_active = true`.catch(() => []),
        sql`SELECT id, name, slug, affiliate_link, tags, description, image, price, discounted_price, discount_percentage, is_featured, is_active, category_id, vender_id, "homView", currency, noindex FROM product WHERE is_active = true ORDER BY id DESC`.catch(() => []),
        sql`SELECT c.id, c.code, c.tags, c.discount, c.expires_at, c.description, c.affiliate_link, c.is_featured, c.is_active, c.category_id, c.name, c.slug, c.currency, d.ky_hieu AS currency_symbol, c.vender_id FROM coupon c LEFT JOIN dm_tiente d ON c.currency = d.ma_tiente WHERE c.is_active = true ORDER BY c.is_featured DESC, c.id DESC`.catch(() => []),
        sql`SELECT id, title, tags, content, affiliate_link, is_featured, is_active, product_id, slug, author, image, excerpt, published_at, noindex FROM review WHERE is_active = true ORDER BY is_featured DESC, id DESC`.catch(() => []),
      ])
    : [[], [], [], [], []];

  const categoriesBySlug = new Map<string, Category>();
  const dbIdToCategorySlug = new Map<number, string>();

  for (const item of Array.isArray(rawCategoriesConfig) ? rawCategoriesConfig : []) {
    const parsed = CategorySchema.safeParse(item);
    if (!parsed.success) continue;
    categoriesBySlug.set(parsed.data.slug, parsed.data);
    for (const dbId of parsed.data.dbCategoryIds) {
      dbIdToCategorySlug.set(dbId, parsed.data.slug);
    }
  }

  for (const row of dbCategories as Record<string, unknown>[]) {
    const slug = cleanOptionalText(row.slug as string);
    const name = cleanOptionalText(row.name as string);
    if (!slug || !name || isTodoName(name) || isTodoName(slug)) continue;
    if (dbIdToCategorySlug.has(Number(row.id)) || categoriesBySlug.has(slug)) continue;
    const parsed = CategorySchema.safeParse({
      id: slug,
      name,
      slug,
      description: cleanText(row.description as string),
      image: Array.isArray(row.image) && row.image[0] ? getSafeImageUrl(String(row.image[0])) : undefined,
      status: 'published',
      featured: Boolean(row.is_featured),
      homepagePriority: typeof row.homepage_priority === 'number' ? row.homepage_priority : undefined,
      noindex: Boolean(row.noindex),
      dbCategoryIds: [Number(row.id)],
    });
    if (parsed.success) {
      categoriesBySlug.set(parsed.data.slug, parsed.data);
      dbIdToCategorySlug.set(Number(row.id), parsed.data.slug);
    }
  }

  const brandsById = new Map<string, Brand>();
  const brandsBySlug = new Map<string, Brand>();
  for (const row of dbBrands as Record<string, unknown>[]) {
    const name = cleanOptionalText(row.name as string);
    const slug = cleanOptionalText(row.slug as string);
    if (!name || !slug || isTodoName(name) || isTodoName(slug)) continue;
    const parsed = BrandSchema.safeParse({
      id: String(row.id),
      name,
      slug,
      tags: cleanOptionalText(row.tags as string) ?? undefined,
      websiteLink: buildOutboundUrl(row.website_link as string) || undefined,
      logo: getSafeImageUrl(Array.isArray(row.image) ? String(row.image[0] || '') : ''),
      categoryId: typeof row.category_id === 'number' ? row.category_id : undefined,
      isFeatured: Boolean(row.is_featured),
      isActive: row.is_active !== false,
      status: 'published',
    });
    if (parsed.success) {
      brandsById.set(parsed.data.id, parsed.data);
      brandsBySlug.set(parsed.data.slug, parsed.data);
    }
  }

  const configProducts: Product[] = [];
  const configById = new Map<string, Product>();
  const configBySlug = new Map<string, Product>();
  for (const raw of Array.isArray(rawProductsConfig) ? rawProductsConfig : []) {
    const rec = raw as Record<string, unknown>;
    const parsed = ProductSchema.safeParse({
      ...rec,
      id: String(rec.id ?? ''),
      brandSlug: (rec.brandSlug ?? rec.vendorSlug) as string | undefined,
      brandName: (rec.brandName ?? rec.vendorName) as string | undefined,
      affiliateLink: buildOutboundUrl((rec.affiliateLink ?? rec.affiliate_link) as string) || '#',
      image: getSafeImageUrl(rec.image as string),
      price: toNumber(rec.discounted_price ?? rec.price),
      isFeatured: Boolean(rec.isFeatured ?? rec.is_featured),
      isActive: rec.isActive !== undefined ? Boolean(rec.isActive) : rec.is_active !== false,
      description: cleanText(rec.description as string),
    });
    if (parsed.success) {
      configProducts.push(parsed.data);
      configById.set(parsed.data.id, parsed.data);
      configBySlug.set(parsed.data.slug, parsed.data);
    }
  }

  const collectedProducts: Product[] = [];
  const seenConfigIds = new Set<string>();
  for (const row of dbProducts as Record<string, unknown>[]) {
    const idStr = String(row.id);
    const slug = cleanOptionalText(row.slug as string);
    const name = cleanOptionalText(row.name as string);
    if (!slug || !name) continue;
    const overlay = configById.get(idStr) ?? configBySlug.get(slug);
    if (overlay) seenConfigIds.add(overlay.id);
    const status = overlay?.status ?? (isTodoName(name) || isTodoName(slug) ? 'draft' : 'published');
    if (status !== 'published' || overlay?.needsReview) continue;

    const mappedCatSlug = overlay?.categorySlug ?? (typeof row.category_id === 'number' ? dbIdToCategorySlug.get(row.category_id) : undefined);
    if (mappedCatSlug && categoriesBySlug.get(mappedCatSlug)?.status === 'draft') continue;
    const brand = row.vender_id ? brandsById.get(String(row.vender_id)) : undefined;
    const rawPrice = toNumber(row.price);
    const rawDiscounted = toNumber(row.discounted_price);
    const effectivePrice = rawDiscounted > 0 ? rawDiscounted : rawPrice > 0 ? rawPrice : overlay?.price ?? 0;
    const compareAt = rawPrice > effectivePrice && effectivePrice > 0 ? rawPrice : overlay?.compareAtPrice;

    const parsed = ProductSchema.safeParse({
      id: idStr,
      name: overlay?.name || name,
      slug,
      status,
      noindex: Boolean(row.noindex) || (overlay?.noindex ?? false),
      affiliateLink: buildOutboundUrl(row.affiliate_link as string, overlay?.affiliateLink ?? brand?.websiteLink) || '#',
      description: overlay?.description || stripHtmlTags(row.description as string),
      image: getSafeImageUrl(Array.isArray(row.image) ? String(row.image[0] || '') : overlay?.image),
      price: effectivePrice,
      compareAtPrice: compareAt,
      discountPercentage: compareAt && effectivePrice > 0 ? Math.round(((compareAt - effectivePrice) / compareAt) * 100) : undefined,
      currency: cleanOptionalText(row.currency as string) ?? overlay?.currency ?? '$',
      isFeatured: Boolean(row.is_featured ?? overlay?.isFeatured),
      isActive: row.is_active !== false,
      homeView: Boolean(row.homView ?? overlay?.homeView),
      categorySlug: mappedCatSlug,
      brandSlug: brand?.slug ?? overlay?.brandSlug,
      brandName: brand?.name ?? overlay?.brandName,
      useCaseIds: overlay?.useCaseIds ?? [],
      verifiedSpecs: overlay?.verifiedSpecs ?? {},
      keySpecs: overlay?.keySpecs ?? {},
      faqs: overlay?.faqs ?? [],
    });
    if (parsed.success) collectedProducts.push(parsed.data);
  }

  for (const cp of configProducts) {
    if (seenConfigIds.has(cp.id) || cp.status !== 'published' || cp.needsReview) continue;
    if (isTodoName(cp.name) || isTodoName(cp.slug)) continue;
    collectedProducts.push(cp);
  }

  const products = dedupeProductsById(collectedProducts);

  const coupons: Coupon[] = [];
  for (const row of dbCoupons as Record<string, unknown>[]) {
    const name = cleanOptionalText(row.name as string) ?? cleanOptionalText(row.description as string);
    if (!name || isTodoName(name) || isTodoName(row.slug as string)) continue;
    const brand = row.vender_id ? brandsById.get(String(row.vender_id)) : undefined;
    const categorySlug = typeof row.category_id === 'number' ? dbIdToCategorySlug.get(row.category_id) : undefined;
    const rawDiscount = cleanText(String(row.discount ?? ''));
    const sym = cleanOptionalText(row.currency_symbol as string) || cleanOptionalText(row.currency as string) || '$';
    const numVal = Number.parseFloat(rawDiscount);
    const isPct = sym === '%' || /%/.test(rawDiscount);

    const parsed = CouponSchema.safeParse({
      id: String(row.id),
      name,
      slug: cleanOptionalText(row.slug as string) ?? `coupon-${row.id}`,
      code: cleanOptionalText(row.code as string) ?? undefined,
      discountType: Number.isFinite(numVal) && numVal > 0 ? (isPct ? 'percent' : 'amount') : undefined,
      discountValue: Number.isFinite(numVal) && numVal > 0 ? numVal : undefined,
      currency: isPct ? undefined : sym,
      verificationStatus: 'untested',
      description: stripHtmlTags(row.description as string) || name,
      affiliateLink: buildOutboundUrl(row.affiliate_link as string, brand?.websiteLink) || '#',
      isFeatured: Boolean(row.is_featured),
      isActive: row.is_active !== false,
      status: 'published',
      expiresAt: row.expires_at ? toValidIsoDate(String(row.expires_at)) : undefined,
      categorySlug,
      brand,
    });
    if (parsed.success) coupons.push(parsed.data);
  }

  const posts: Post[] = [];
  for (const row of dbReviews as Record<string, unknown>[]) {
    const title = cleanOptionalText(row.title as string);
    const slug = cleanOptionalText(row.slug as string);
    if (!title || !slug || isTodoName(title) || isTodoName(slug)) continue;
    const parsed = PostSchema.safeParse({
      id: String(row.id),
      title,
      slug,
      content: sanitizeRichHtml(row.content as string),
      author: cleanOptionalText(row.author as string) ?? `${siteConfig.brand.name} Editorial`,
      image: getSafeImageUrl(Array.isArray(row.image) ? String(row.image[0] || '') : ''),
      affiliateLink: buildOutboundUrl(row.affiliate_link as string) || undefined,
      handsOn: false,
      isFeatured: Boolean(row.is_featured),
      isActive: row.is_active !== false,
      status: 'published',
      noindex: Boolean(row.noindex),
      datePublished: row.published_at ? toValidIsoDate(String(row.published_at)) : undefined,
    });
    if (parsed.success) posts.push(parsed.data);
  }

  const brandCounts = new Map<string, { products: number; coupons: number }>();
  for (const p of products) {
    if (!p.brandSlug) continue;
    const c = brandCounts.get(p.brandSlug) ?? { products: 0, coupons: 0 };
    c.products++;
    brandCounts.set(p.brandSlug, c);
  }
  for (const cp of coupons) {
    if (!cp.brand?.slug) continue;
    const c = brandCounts.get(cp.brand.slug) ?? { products: 0, coupons: 0 };
    c.coupons++;
    brandCounts.set(cp.brand.slug, c);
  }

  const brands: BrandWithCounts[] = [];
  for (const b of Array.from(brandsBySlug.values())) {
    const counts = brandCounts.get(b.slug) ?? { products: 0, coupons: 0 };
    if (counts.products === 0 && counts.coupons === 0) continue;
    brands.push({ ...b, productCount: counts.products, couponCount: counts.coupons });
  }
  brands.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.couponCount - a.couponCount || b.productCount - a.productCount);

  const categories: CategoryWithCounts[] = [];
  for (const cat of Array.from(categoriesBySlug.values())) {
    if (cat.status !== 'published') continue;
    const catProducts = products.filter((p) => p.categorySlug === cat.slug);
    const catCoupons = coupons.filter((c) => c.categorySlug === cat.slug);
    if (catProducts.length === 0 && catCoupons.length === 0) continue;
    categories.push({ ...cat, productCount: catProducts.length, couponCount: catCoupons.length, brandCount: 0 });
  }
  categories.sort((a, b) => {
    const pA = a.homepagePriority ?? a.displayOrder ?? 999;
    const pB = b.homepagePriority ?? b.displayOrder ?? 999;
    if (pA !== pB) return pA - pB;
    return b.productCount + b.couponCount - (a.productCount + a.couponCount);
  });

  return { categories, brands, products, coupons, posts };
}

export function getCatalog() {
  if (!cachedCatalogPromise) {
    cachedCatalogPromise = buildNormalizedCatalog();
  }
  return cachedCatalogPromise;
}

export async function getHomePageData() {
  const { categories, brands, products, coupons, posts } = await getCatalog();
  const discounted = products.filter((p) => (p.discountPercentage ?? 0) > 0);
  const rest = products.filter((p) => (p.discountPercentage ?? 0) <= 0);
  const hotDeals = applyBrandDiversity([...discounted, ...rest], 2, 8);
  return {
    categories,
    brands,
    hotDeals,
    allProducts: products,
    featuredCoupons: coupons,
    featuredPosts: posts.slice(0, 3),
    stats: {
      storeCount: brands.length,
      couponCount: coupons.length,
      productCount: products.length,
      categoryCount: categories.length,
    },
  };
}

export async function getPublishedCategories() {
  return (await getCatalog()).categories;
}

export async function getCategoryBySlug(slug: string) {
  return (await getCatalog()).categories.find((c) => c.slug === slug) ?? null;
}

export async function getPublishedBrands() {
  return (await getCatalog()).brands;
}

export async function getBrandBySlug(slug: string) {
  const { brands, products, coupons } = await getCatalog();
  const brand = brands.find((b) => b.slug === slug);
  if (!brand) return null;
  return {
    brand,
    products: dedupeProductsById(products.filter((p) => p.brandSlug === brand.slug)),
    coupons: coupons.filter((c) => c.brand?.slug === brand.slug),
  };
}

export async function getPublishedProducts(options?: { categorySlug?: string; brandSlug?: string }) {
  let list = (await getCatalog()).products;
  if (options?.categorySlug) list = list.filter((p) => p.categorySlug === options.categorySlug);
  if (options?.brandSlug) list = list.filter((p) => p.brandSlug === options.brandSlug);
  return dedupeProductsById(list);
}

export async function getProductBySlug(slug: string) {
  const { products, categories, brands, coupons } = await getCatalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) return null;
  return {
    product,
    category: product.categorySlug ? categories.find((c) => c.slug === product.categorySlug) ?? null : null,
    brand: product.brandSlug ? brands.find((b) => b.slug === product.brandSlug) ?? null : null,
    relatedProducts: dedupeProductsById(
      products.filter((p) => p.id !== product.id && (p.categorySlug === product.categorySlug || p.brandSlug === product.brandSlug))
    ).slice(0, 4),
    relatedCoupons: coupons.filter((c) => c.brand?.slug === product.brandSlug || c.categorySlug === product.categorySlug).slice(0, 6),
  };
}

export async function getPublishedCoupons(options?: { brandSlug?: string; categorySlug?: string }) {
  let list = (await getCatalog()).coupons;
  if (options?.brandSlug) list = list.filter((c) => c.brand?.slug === options.brandSlug);
  if (options?.categorySlug) list = list.filter((c) => c.categorySlug === options.categorySlug);
  return list;
}

export async function getCouponBySlug(slugOrId: string) {
  return (await getCatalog()).coupons.find((c) => c.slug === slugOrId || c.id === slugOrId) ?? null;
}

export async function getPublishedPosts(limit?: number) {
  const posts = (await getCatalog()).posts;
  return typeof limit === 'number' ? posts.slice(0, limit) : posts;
}

export async function getPostBySlug(slug: string) {
  const { posts, coupons } = await getCatalog();
  const post = posts.find((p) => p.slug === slug);
  if (!post) return null;
  return { post, relatedCoupons: coupons.slice(0, 4) };
}
