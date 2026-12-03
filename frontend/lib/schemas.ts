import { z } from 'zod';

export const PublishStatusSchema = z.enum(['published', 'draft']).default('published');
export const SpecTypeSchema = z.enum(['number', 'text', 'boolean']);
export const SpecValueSchema = z.union([z.string(), z.number(), z.boolean()]);
export const FilterOperatorSchema = z.enum([
  'eq',
  'neq',
  'gte',
  'lte',
  'gt',
  'lt',
  'includes',
  'in',
]);

export const SpecDefinitionSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  unit: z.string().optional(),
  type: SpecTypeSchema,
  required: z.boolean().optional().default(false),
  showInCard: z.boolean().default(false),
  showInComparison: z.boolean().default(false),
  filterable: z.boolean().optional().default(true),
  comparable: z.boolean().optional().default(true),
  sortable: z.boolean().optional().default(true),
  priority: z.number().int().optional().default(100),
});

export const ProductFilterRuleSchema = z.object({
  attribute: z.string().min(1),
  operator: FilterOperatorSchema,
  value: z.union([z.string(), z.number(), z.boolean(), z.array(z.union([z.string(), z.number()]))]),
});

export const CategoryUseCaseSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  filter: ProductFilterRuleSchema.optional(),
});

export const FinderQuestionOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().optional(),
  filters: z.array(ProductFilterRuleSchema),
});

export const FinderQuestionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(['single', 'multiple']),
  options: z.array(FinderQuestionOptionSchema).min(1),
});

export const FaqItemSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const CategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional().default(''),
  image: z.string().optional(),
  status: PublishStatusSchema,
  noindex: z.boolean().optional().default(false),
  isPrimary: z.boolean().optional().default(false),
  featured: z.boolean().optional().default(false),
  homepagePriority: z.number().int().optional(),
  displayOrder: z.number().int().optional().default(999),
  dbCategoryIds: z.array(z.number().int()).optional().default([]),
  attributes: z.array(SpecDefinitionSchema).default([]),
  useCases: z.array(CategoryUseCaseSchema).default([]),
  finderQuestions: z.array(FinderQuestionSchema).default([]),
  disclaimers: z.array(z.string()).optional().default([]),
  faqs: z.array(FaqItemSchema).optional().default([]),
  updatedAt: z.string().optional(),
});

export const BrandSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  tags: z.string().optional(),
  websiteLink: z.string().optional(),
  logo: z.string().default('/logo.png'),
  categoryId: z.number().int().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  status: PublishStatusSchema,
  noindex: z.boolean().optional().default(false),
  faqs: z.array(FaqItemSchema).optional().default([]),
  updatedAt: z.string().optional(),
});

export const ProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  status: PublishStatusSchema,
  noindex: z.boolean().optional().default(false),
  needsReview: z.boolean().optional().default(false),
  affiliateLink: z.string().default('#'),
  tags: z.string().optional(),
  description: z.string().default(''),
  image: z.string().default('/logo.png'),
  price: z.number().nonnegative().default(0),
  compareAtPrice: z.number().nonnegative().optional(),
  priceCheckedAt: z.string().optional(),
  discountPercentage: z.number().nonnegative().optional(),
  currency: z.string().min(1).default('$'),
  currencyCode: z.string().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  homeView: z.boolean().default(false),
  reviewCount: z.number().int().positive().optional(),
  reviewSource: z.string().optional(),
  reviewsFirstPartyGenuine: z.boolean().optional().default(false),
  ratingValue: z.string().optional(),
  categorySlug: z.string().optional(),
  categoryId: z.number().int().optional(),
  brandSlug: z.string().optional(),
  brandName: z.string().optional(),
  brandId: z.string().optional(),
  useCaseIds: z.array(z.string()).optional().default([]),
  specSourceUrl: z.string().optional(),
  verifiedSpecs: z.record(z.string(), z.boolean()).optional().default({}),
  keySpecs: z.record(z.string(), SpecValueSchema).default({}),
  faqs: z.array(FaqItemSchema).optional().default([]),
  updatedAt: z.string().optional(),
});

export const CouponDiscountTypeSchema = z.enum(['percent', 'amount']);
export const CouponVerificationStatusSchema = z.enum(['tested', 'untested']);

export const CouponSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().optional(),
  code: z.string().optional(),
  tags: z.string().optional(),
  discountType: CouponDiscountTypeSchema.optional(),
  discountValue: z.number().positive().optional(),
  currency: z.string().optional(),
  verificationStatus: CouponVerificationStatusSchema.default('untested'),
  lastTestedDate: z.string().optional(),
  description: z.string().default(''),
  affiliateLink: z.string().default('#'),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  status: PublishStatusSchema,
  expiresAt: z.string().optional(),
  categorySlug: z.string().optional(),
  categoryId: z.number().int().optional(),
  brand: BrandSchema.optional(),
  updatedAt: z.string().optional(),
});

export const PostSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  slug: z.string().min(1),
  content: z.string().default(''),
  tags: z.string().optional(),
  author: z.string().default('Editorial Team'),
  image: z.string().default('/logo.png'),
  affiliateLink: z.string().optional(),
  handsOn: z.boolean().default(false),
  sourceUrl: z.string().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  status: PublishStatusSchema,
  noindex: z.boolean().optional().default(false),
  datePublished: z.string().optional(),
  dateModified: z.string().optional(),
  faqs: z.array(FaqItemSchema).optional().default([]),
});

export const RevalidateRequestSchema = z.object({
  type: z.enum(['product', 'coupon', 'brand', 'category', 'post', 'all']).optional(),
  slug: z.string().optional(),
  tags: z.array(z.string().min(1)).optional(),
  paths: z.array(z.string().startsWith('/')).optional(),
});

export type PublishStatus = z.infer<typeof PublishStatusSchema>;
export type SpecType = z.infer<typeof SpecTypeSchema>;
export type SpecValue = z.infer<typeof SpecValueSchema>;
export type FilterOperator = z.infer<typeof FilterOperatorSchema>;
export type SpecDefinition = z.infer<typeof SpecDefinitionSchema>;
export type ProductFilterRule = z.infer<typeof ProductFilterRuleSchema>;
export type CategoryUseCase = z.infer<typeof CategoryUseCaseSchema>;
export type FinderQuestionOption = z.infer<typeof FinderQuestionOptionSchema>;
export type FinderQuestion = z.infer<typeof FinderQuestionSchema>;
export type FaqItem = z.infer<typeof FaqItemSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type Brand = z.infer<typeof BrandSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type Coupon = z.infer<typeof CouponSchema>;
export type Post = z.infer<typeof PostSchema>;
export type RevalidateRequest = z.infer<typeof RevalidateRequestSchema>;
