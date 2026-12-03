import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

const root = process.cwd();
const outDir = path.join(root, 'out');
const MAX_FILES_LIMIT = 15000;

function countFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += countFiles(full);
    else total++;
  }
  return total;
}

async function run() {
  if (!fs.existsSync(outDir)) {
    throw new Error('Missing out/ directory. Run next build first.');
  }

  const fileCount = countFiles(outDir);
  console.log(`[postbuild] Generated ${fileCount} static files in out/ (limit: ${MAX_FILES_LIMIT}).`);
  if (fileCount > MAX_FILES_LIMIT) {
    console.error(`[postbuild] File count ${fileCount} exceeds ${MAX_FILES_LIMIT} safety threshold!`);
    process.exit(1);
  }

  const publicIndexing = process.env.PUBLIC_INDEXING === 'true';
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://newcodedeals-cf-frontend-test.workers.dev').replace(/\/+$/, '');

  // 1. robots.txt
  const robotsTxt = publicIndexing
    ? `User-agent: *\nAllow: /\nDisallow: /go/\nDisallow: /search\nSitemap: ${siteUrl}/sitemap.xml\n`
    : `User-agent: *\nDisallow: /\n`;
  fs.writeFileSync(path.join(outDir, 'robots.txt'), robotsTxt, 'utf8');

  // 2. Collect HTML pages for sitemap.xml
  const htmlRoutes = [];
  function walkHtml(dir, rel = '') {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walkHtml(full, nextRel);
      else if (entry.name.endsWith('.html') && !entry.name.startsWith('404') && !entry.name.startsWith('_not-found')) {
        const clean = nextRel === 'index.html' ? '/' : `/${nextRel.replace(/\.html$/, '')}`;
        if (clean !== '/search') htmlRoutes.push(clean);
      }
    }
  }
  walkHtml(outDir);

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${htmlRoutes
    .map((r) => `  <url><loc>${r === '/' ? siteUrl : `${siteUrl}${r}`}</loc></url>`)
    .join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8');

  // 3. Optional static _redirects + search-index.json from Neon
  const conn = process.env.DATABASE_URL_READONLY || process.env.DATABASE_URL;
  const searchItems = [];
  const redirectLines = [];

  if (conn) {
    try {
      const sql = neon(conn);
      const [products, coupons, brands, categories] = await Promise.all([
        sql`SELECT id, name, slug, affiliate_link FROM product WHERE is_active = true`,
        sql`SELECT c.id, c.name, c.slug, c.affiliate_link, v.website_link FROM coupon c LEFT JOIN vender v ON c.vender_id = v.id WHERE c.is_active = true`,
        sql`SELECT id, name, slug, website_link FROM vender WHERE is_active = true`,
        sql`SELECT id, name, slug FROM categorys WHERE is_active = true`,
      ]);

      for (const p of products) {
        if (p.slug && p.name && !/^todo\b/i.test(p.name)) {
          searchItems.push({ label: p.name, href: `/product/${p.slug}`, type: 'Product' });
        }
        if (p.affiliate_link && /^https?:\/\//i.test(p.affiliate_link)) {
          redirectLines.push(`/go/product/${p.id} ${p.affiliate_link} 302`);
        }
      }
      for (const c of coupons) {
        const dest = c.affiliate_link || c.website_link;
        if (dest && /^https?:\/\//i.test(dest)) {
          redirectLines.push(`/go/coupon/${c.id} ${dest} 302`);
        }
      }
      for (const b of brands) {
        if (b.slug && b.name) {
          searchItems.push({ label: b.name, href: `/store/${b.slug}`, type: 'Brand' });
        }
        if (b.website_link && /^https?:\/\//i.test(b.website_link)) {
          redirectLines.push(`/go/brand/${b.id} ${b.website_link} 302`);
        }
      }
      for (const cat of categories) {
        if (cat.slug && cat.name) {
          searchItems.push({ label: cat.name, href: `/categories/${cat.slug}`, type: 'Category' });
        }
      }
    } catch (err) {
      console.warn('[postbuild] Skipped DB-backed search/redirects:', err.message);
    }
  }

  fs.writeFileSync(path.join(outDir, 'search-index.json'), JSON.stringify(searchItems), 'utf8');
  if (process.env.GO_REDIRECT_MODE !== 'worker' && redirectLines.length <= 2000) {
    fs.writeFileSync(path.join(outDir, '_redirects'), redirectLines.join('\n') + '\n', 'utf8');
  }
  console.log(`[postbuild] Wrote sitemap.xml (${htmlRoutes.length} URLs), robots.txt, search-index.json (${searchItems.length} items), _redirects (${redirectLines.length} rules).`);
}

run();
