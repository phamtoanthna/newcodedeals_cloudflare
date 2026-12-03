import fs from 'node:fs';
import path from 'node:path';

const outDir = path.join(process.cwd(), 'out');
const failures = [];
const titles = new Map();
const descriptions = new Map();

function walkHtml(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkHtml(full));
    else if (entry.name.endsWith('.html') && !entry.name.startsWith('404') && !entry.name.startsWith('_not-found') && entry.name !== '_.html') {
      out.push(full);
    }
  }
  return out;
}

const files = walkHtml(outDir);
for (const file of files) {
  const rel = path.relative(outDir, file);
  const html = fs.readFileSync(file, 'utf8');
  const visible = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');

  const h1Count = [...html.matchAll(/<h1\b/gi)].length;
  if (h1Count !== 1) failures.push(`${rel}: expected 1 <h1>, found ${h1Count}`);

  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
  if (!title) failures.push(`${rel}: missing <title>`);
  else if (titles.has(title)) failures.push(`${rel}: duplicate <title> with ${titles.get(title)}`);
  else titles.set(title, rel);

  const desc = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim() || '';
  if (!desc) failures.push(`${rel}: missing meta description`);
  else if (descriptions.has(desc)) failures.push(`${rel}: duplicate meta description with ${descriptions.get(desc)}`);
  else descriptions.set(desc, rel);

  if (!/<link\s+rel="canonical"/i.test(html)) failures.push(`${rel}: missing canonical`);

  for (const m of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(m[1]); } catch { failures.push(`${rel}: invalid JSON-LD`); }
  }

  for (const pat of [/\btodo\b/i, /\bundefined\b/, /\bnull\b/]) {
    if (pat.test(visible)) failures.push(`${rel}: leaked ${pat}`);
  }
}

if (failures.length > 0) {
  console.error('❌ [verify-export] Failed:');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}
console.log(`✅ [verify-export] Passed ${files.length} exported HTML pages.`);
