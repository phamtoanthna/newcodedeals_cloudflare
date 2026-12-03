const PROD_URL = (process.env.PROD_URL || 'https://newcodedeals.com').replace(/\/+$/, '');
const TEST_URL = (process.env.TEST_URL || 'https://newcodedeals-cf-frontend-test.workers.dev').replace(/\/+$/, '');
const PATHS = ['/', '/categories/e-bikes', '/stores', '/products', '/blog'];

async function inspectPage(baseUrl, route) {
  const res = await fetch(`${baseUrl}${route}`);
  const html = await res.text();
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
  const h1Count = [...html.matchAll(/<h1\b/gi)].length;
  const desc = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim() || '';
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i)?.[1]?.trim() || '';
  const goLinks = [...html.matchAll(/href="(\/go\/[^"]+)"/g)].length;
  let jsonLdValid = true;
  for (const m of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(m[1]); } catch { jsonLdValid = false; }
  }
  return { status: res.status, title, h1Count, hasDesc: Boolean(desc), hasCanonical: Boolean(canonical), jsonLdValid, goLinks };
}

async function run() {
  console.log(`Comparing PROD (${PROD_URL}) vs TEST (${TEST_URL})\n`);
  for (const p of PATHS) {
    const [prod, test] = await Promise.all([inspectPage(PROD_URL, p), inspectPage(TEST_URL, p)]);
    const pass = prod.status === 200 && test.status === 200 && prod.h1Count === 1 && test.h1Count === 1 && test.jsonLdValid;
    console.log(`${pass ? 'PASS' : 'FAIL'} ${p} | prod(${prod.status}, h1=${prod.h1Count}, go=${prod.goLinks}) vs test(${test.status}, h1=${test.h1Count}, go=${test.goLinks})`);
  }
}

run();
