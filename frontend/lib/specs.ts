import type {
  Category,
  FinderQuestion,
  Product,
  ProductFilterRule,
  SpecDefinition,
  SpecValue,
} from './schemas';
import { cleanOptionalText } from './sanitize';
import { formatPrice } from './format';

export const MISSING_SPEC_THRESHOLD = 0.3;

export interface DynamicFilterOption {
  id: string;
  label: string;
  count: number;
  rule: ProductFilterRule;
}

export interface DynamicFilterGroup {
  key: string;
  label: string;
  unit?: string;
  type: SpecDefinition['type'];
  options: DynamicFilterOption[];
}

export interface ProductHighlightBadge {
  productId: string;
  label: string;
  specKey: string;
}

/**
 * Deduplicates an array of products by `id` AND normalized name while preserving input order.
 */
export function dedupeProductsById(products: readonly Product[]): Product[] {
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const out: Product[] = [];
  for (const item of products) {
    if (!item?.id || seenIds.has(item.id)) continue;
    const normName = item.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (normName && seenNames.has(normName)) continue;
    seenIds.add(item.id);
    if (normName) seenNames.add(normName);
    out.push(item);
  }
  return out;
}

/**
 * Enforces brand diversity on mixed-brand grids (at most `maxPerBrand` items per brand)
 * up to `limit` items, deduped by id and normalized name.
 */
export function applyBrandDiversity(
  products: readonly Product[],
  maxPerBrand = 2,
  limit = 8
): Product[] {
  const deduped = dedupeProductsById(products);
  const counts = new Map<string, number>();
  const out: Product[] = [];

  for (const item of deduped) {
    if (out.length >= limit) break;
    const brandKey = (item.brandSlug || item.brandName || item.id).toLowerCase();
    const current = counts.get(brandKey) ?? 0;
    if (current >= maxPerBrand) continue;
    counts.set(brandKey, current + 1);
    out.push(item);
  }

  return out;
}

/**
 * Returns a product's spec value ONLY if verified (`verifiedSpecs[key] === true`)
 * and the value is clean/non-empty.
 */
export function getVerifiedSpecValue(product: Product, key: string): SpecValue | null {
  if (!product.verifiedSpecs || product.verifiedSpecs[key] !== true) {
    return null;
  }
  const raw = product.keySpecs?.[key];
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'string') {
    return cleanOptionalText(raw);
  }
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  return raw;
}

/**
 * Formats a verified spec value with optional unit for UI cells.
 */
export function formatSpecValue(
  value: SpecValue | null,
  attr?: { unit?: string; type?: string }
): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  const text = String(value).trim();
  if (!text) return null;
  if (attr?.unit && typeof value === 'number') {
    return `${text} ${attr.unit}`;
  }
  return text;
}

/**
 * Checks whether a single ProductFilterRule matches a product.
 * Supports core numeric product fields (`price`, `discountPercentage`) and verified `keySpecs`.
 */
export function matchesFilterRule(product: Product, rule: ProductFilterRule): boolean {
  let candidate: SpecValue | null = null;

  if (rule.attribute === 'price') {
    candidate = product.price > 0 ? product.price : null;
  } else if (rule.attribute === 'discountPercentage') {
    candidate = typeof product.discountPercentage === 'number' ? product.discountPercentage : null;
  } else {
    candidate = getVerifiedSpecValue(product, rule.attribute);
  }

  if (candidate === null || candidate === undefined) {
    return false;
  }

  const target = rule.value;

  switch (rule.operator) {
    case 'eq':
      return String(candidate).toLowerCase() === String(target).toLowerCase();
    case 'neq':
      return String(candidate).toLowerCase() !== String(target).toLowerCase();
    case 'gte':
      return typeof candidate === 'number' && typeof target === 'number' && candidate >= target;
    case 'lte':
      return typeof candidate === 'number' && typeof target === 'number' && candidate <= target;
    case 'gt':
      return typeof candidate === 'number' && typeof target === 'number' && candidate > target;
    case 'lt':
      return typeof candidate === 'number' && typeof target === 'number' && candidate < target;
    case 'includes':
      return (
        typeof candidate === 'string' &&
        typeof target === 'string' &&
        candidate.toLowerCase().includes(target.toLowerCase())
      );
    case 'in':
      return (
        Array.isArray(target) &&
        target.some((v) => String(v).toLowerCase() === String(candidate).toLowerCase())
      );
    default:
      return false;
  }
}

export function matchesAllRules(product: Product, rules: readonly ProductFilterRule[]): boolean {
  return rules.every((rule) => matchesFilterRule(product, rule));
}

/**
 * Calculates how many products in `products` have a missing or unverified value for `key`.
 */
export function getMissingRate(products: readonly Product[], key: string): number {
  if (products.length === 0) return 1;
  let missing = 0;
  for (const product of products) {
    if (getVerifiedSpecValue(product, key) === null) {
      missing++;
    }
  }
  return missing / products.length;
}

/**
 * Returns spec attributes suitable for comparison columns, ordered by priority,
 * keeping only attributes where at least 1 product in the set has a verified value.
 */
export function getComparisonAttributes(
  category: Category,
  products: readonly Product[]
): SpecDefinition[] {
  return [...category.attributes]
    .filter((attr) => attr.showInComparison || attr.comparable)
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))
    .filter((attr) => products.some((p) => getVerifiedSpecValue(p, attr.key) !== null));
}

/**
 * Returns spec attributes designated for product cards, ordered by priority.
 */
export function getCardAttributes(category: Category): SpecDefinition[] {
  return [...category.attributes]
    .filter((attr) => attr.showInCard)
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
}

/**
 * Data-driven filter generator:
 * - Works identically for ANY category (0 hardcoded attribute names).
 * - Hides specs where >30% of products lack verified data.
 * - Hides filter groups that yield fewer than 2 distinct values / options.
 */
export function generateDynamicFilters(
  category: Category,
  products: readonly Product[]
): DynamicFilterGroup[] {
  if (products.length < 2) return [];

  const groups: DynamicFilterGroup[] = [];
  const sortedAttrs = [...category.attributes]
    .filter((attr) => attr.filterable !== false)
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));

  for (const attr of sortedAttrs) {
    if (getMissingRate(products, attr.key) > MISSING_SPEC_THRESHOLD) {
      continue;
    }

    const values: SpecValue[] = [];
    for (const product of products) {
      const val = getVerifiedSpecValue(product, attr.key);
      if (val !== null) values.push(val);
    }

    if (attr.type === 'boolean') {
      const trueCount = values.filter((v) => v === true).length;
      const falseCount = values.filter((v) => v === false).length;
      if (trueCount > 0 && falseCount > 0) {
        groups.push({
          key: attr.key,
          label: attr.label,
          unit: attr.unit,
          type: attr.type,
          options: [
            {
              id: `${attr.key}:true`,
              label: 'Yes',
              count: trueCount,
              rule: { attribute: attr.key, operator: 'eq', value: true },
            },
            {
              id: `${attr.key}:false`,
              label: 'No',
              count: falseCount,
              rule: { attribute: attr.key, operator: 'eq', value: false },
            },
          ],
        });
      }
      continue;
    }

    if (attr.type === 'number') {
      const nums = values.filter((v): v is number => typeof v === 'number');
      const uniqueNums = Array.from(new Set(nums)).sort((a, b) => a - b);
      if (uniqueNums.length < 2) continue;

      if (uniqueNums.length <= 4) {
        groups.push({
          key: attr.key,
          label: attr.label,
          unit: attr.unit,
          type: attr.type,
          options: uniqueNums.map((num) => ({
            id: `${attr.key}:eq:${num}`,
            label: attr.unit ? `${num} ${attr.unit}` : `${num}`,
            count: nums.filter((n) => n === num).length,
            rule: { attribute: attr.key, operator: 'eq', value: num },
          })),
        });
      } else {
        const min = uniqueNums[0]!;
        const max = uniqueNums[uniqueNums.length - 1]!;
        const mid = uniqueNums[Math.floor(uniqueNums.length / 2)]!;
        const lowLabel = attr.unit ? `Up to ${mid} ${attr.unit}` : `Up to ${mid}`;
        const highLabel = attr.unit ? `${mid}+ ${attr.unit}` : `${mid}+`;
        const lowCount = nums.filter((n) => n <= mid).length;
        const highCount = nums.filter((n) => n >= mid).length;
        if (lowCount > 0 && highCount > 0 && min < max) {
          groups.push({
            key: attr.key,
            label: attr.label,
            unit: attr.unit,
            type: attr.type,
            options: [
              {
                id: `${attr.key}:lte:${mid}`,
                label: lowLabel,
                count: lowCount,
                rule: { attribute: attr.key, operator: 'lte', value: mid },
              },
              {
                id: `${attr.key}:gte:${mid}`,
                label: highLabel,
                count: highCount,
                rule: { attribute: attr.key, operator: 'gte', value: mid },
              },
            ],
          });
        }
      }
      continue;
    }

    // Text attribute: group by distinct values
    const counts = new Map<string, number>();
    for (const v of values) {
      const s = String(v).trim();
      if (!s) continue;
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    if (counts.size >= 2) {
      const options: DynamicFilterOption[] = Array.from(counts.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([val, count]) => ({
          id: `${attr.key}:${val}`,
          label: val,
          count,
          rule: { attribute: attr.key, operator: 'eq', value: val },
        }));

      groups.push({
        key: attr.key,
        label: attr.label,
        unit: attr.unit,
        type: attr.type,
        options,
      });
    }
  }

  return groups;
}

/**
 * Generates or validates Quick Finder questions strictly from category attributes & verified data.
 * - Filters out configured questions if any referenced spec has >30% missing/unverified values or <2 matching options.
 * - If no configured questions survive (or none exist), synthesizes up to 3 questions from `generateDynamicFilters` + price.
 */
export function buildQuickFinderQuestions(
  category: Category,
  products: readonly Product[]
): FinderQuestion[] {
  if (products.length < 2) return [];

  const validConfigured: FinderQuestion[] = [];

  for (const question of category.finderQuestions) {
    const referencedAttributes = new Set<string>();
    for (const opt of question.options) {
      for (const f of opt.filters) {
        referencedAttributes.add(f.attribute);
      }
    }

    let missingSpecExceeded = false;
    for (const attr of Array.from(referencedAttributes)) {
      if (attr === 'price' || attr === 'discountPercentage') continue;
      if (getMissingRate(products, attr) > MISSING_SPEC_THRESHOLD) {
        missingSpecExceeded = true;
        break;
      }
    }
    if (missingSpecExceeded) continue;

    // Keep only options that match >= 1 product in the current published set
    const activeOptions = question.options.filter((opt) =>
      products.some((p) => matchesAllRules(p, opt.filters))
    );

    if (activeOptions.length >= 2) {
      validConfigured.push({
        ...question,
        options: activeOptions,
      });
    }
  }

  if (validConfigured.length > 0) {
    return validConfigured;
  }

  // Fallback: auto-generate FinderQuestions purely from actual spec + price distributions
  const generated: FinderQuestion[] = [];
  const priced = products.filter((p) => p.price > 0).map((p) => p.price).sort((a, b) => a - b);
  if (priced.length >= 2) {
    const first = priced[0]!;
    const last = priced[priced.length - 1]!;
    if (last > first) {
      const median = priced[Math.floor(priced.length / 2)]!;
      const currency = products.find((p) => p.price > 0)?.currency ?? '$';
      const formattedMedian = formatPrice(median, currency) ?? `$${median}`;
      generated.push({
        id: 'budget',
        label: 'What is your target budget?',
        type: 'single',
        options: [
          {
            id: 'budget-under',
            label: `Up to ${formattedMedian}`,
            filters: [{ attribute: 'price', operator: 'lte', value: median }],
          },
          {
            id: 'budget-over',
            label: `${formattedMedian} and above`,
            filters: [{ attribute: 'price', operator: 'gte', value: median }],
          },
        ],
      });
    }
  }

  const dynamicFilters = generateDynamicFilters(category, products).slice(0, 2);
  for (const group of dynamicFilters) {
    generated.push({
      id: `finder-${group.key}`,
      label: `Preferred ${group.label}`,
      type: 'single',
      options: group.options.map((opt) => ({
        id: opt.id,
        label: opt.label,
        filters: [opt.rule],
      })),
    });
  }

  return generated;
}

/**
 * Computes factual comparison callouts (no subjective editorial text):
 * - Lowest Price among priced products (>= 2 distinct prices).
 * - Highest value for the primary sortable numeric spec (>= 2 distinct values).
 */
export function computeFactualHighlights(
  category: Category,
  products: readonly Product[]
): Map<string, string[]> {
  const badges = new Map<string, string[]>();
  const addBadge = (productId: string, label: string) => {
    const list = badges.get(productId) ?? [];
    if (!list.includes(label)) list.push(label);
    badges.set(productId, list);
  };

  if (products.length < 2) return badges;

  // 1. Lowest listed price
  const priced = products.filter((p) => p.price > 0);
  const uniquePrices = new Set(priced.map((p) => p.price));
  if (uniquePrices.size >= 2) {
    let minPrice = Infinity;
    for (const p of priced) {
      if (p.price < minPrice) minPrice = p.price;
    }
    for (const p of priced) {
      if (p.price === minPrice) {
        addBadge(p.id, 'Lowest Listed Price');
      }
    }
  }

  // 2. Top numeric spec value for the highest-priority comparable numeric attribute
  const numericAttrs = [...category.attributes]
    .filter((a) => a.type === 'number' && (a.showInComparison || a.comparable))
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));

  for (const attr of numericAttrs.slice(0, 1)) {
    const entries: { id: string; val: number }[] = [];
    for (const p of products) {
      const val = getVerifiedSpecValue(p, attr.key);
      if (typeof val === 'number') entries.push({ id: p.id, val });
    }
    const distinctVals = new Set(entries.map((e) => e.val));
    if (distinctVals.size >= 2) {
      const maxVal = Math.max(...entries.map((e) => e.val));
      const isWeight = /weight|mass/i.test(attr.key) || /weight/i.test(attr.label);
      if (isWeight) {
        const minVal = Math.min(...entries.map((e) => e.val));
        for (const e of entries) {
          if (e.val === minVal) addBadge(e.id, `Lightest (${attr.label})`);
        }
      } else {
        for (const e of entries) {
          if (e.val === maxVal) addBadge(e.id, `Highest ${attr.label}`);
        }
      }
    }
  }

  return badges;
}
