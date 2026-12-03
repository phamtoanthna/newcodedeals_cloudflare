import { z } from 'zod';

export interface EntityConfig {
  table: string;
  columns: readonly string[];
  orderBy: string;
  softDelete: boolean;
}

export const WHITELISTED_ENTITIES: Record<string, EntityConfig> = {
  categories: {
    table: 'categorys',
    columns: [
      'name', 'slug', 'description', 'affiliate_link', 'tags', 'image',
      'is_featured', 'is_active', 'homepage_priority', 'seo_title', 'seo_description', 'noindex',
    ],
    orderBy: 'id DESC',
    softDelete: true,
  },
  vendors: {
    table: 'vender',
    columns: ['name', 'slug', 'tags', 'website_link', 'is_featured', 'is_active', 'image', 'category_id'],
    orderBy: 'id DESC',
    softDelete: true,
  },
  products: {
    table: 'product',
    columns: [
      'name', 'slug', 'affiliate_link', 'tags', 'description', 'image', 'price',
      'discounted_price', 'discount_percentage', 'is_featured', 'is_active',
      'category_id', 'vender_id', 'currency', 'seo_title', 'seo_description', 'noindex',
    ],
    orderBy: 'id DESC',
    softDelete: true,
  },
  coupons: {
    table: 'coupon',
    columns: [
      'name', 'slug', 'code', 'tags', 'discount', 'discount_type', 'currency',
      'expires_at', 'description', 'affiliate_link', 'is_featured', 'is_active',
      'category_id', 'vender_id',
    ],
    orderBy: 'id DESC',
    softDelete: true,
  },
  reviews: {
    table: 'review',
    columns: [
      'title', 'slug', 'tags', 'content', 'excerpt', 'affiliate_link',
      'is_featured', 'is_active', 'product_id', 'author', 'image', 'published_at', 'noindex',
    ],
    orderBy: 'id DESC',
    softDelete: true,
  },
  google_tags: {
    table: 'google_tags',
    columns: ['link_path', 'google_ads_id'],
    orderBy: 'id DESC',
    softDelete: false,
  },
  currencies: {
    table: 'dm_tiente',
    columns: ['ma_tiente', 'ten_tiente', 'ky_hieu', 'dang_kich_hoat'],
    orderBy: 'id ASC',
    softDelete: false,
  },
  users: {
    table: 'user',
    columns: ['username', 'email', 'first_name', 'last_name', 'is_active', 'role'],
    orderBy: 'id DESC',
    softDelete: true,
  },
};

export const LoginPayloadSchema = z.object({
  username: z.string().min(1).max(120),
  password: z.string().min(1).max(200),
});

export function sanitizeHtmlServer(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/href\s*=\s*(["'])\s*javascript:[^"']*\1/gi, 'href="#"')
    .trim();
}
