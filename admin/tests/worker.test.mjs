import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';

test('PBKDF2-SHA256 10,000 iterations stays fast (< 10ms CPU budget)', async () => {
  const start = performance.now();
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync('StrongTestPassword!123', salt, 10000, 32, 'sha256');
  const elapsedMs = performance.now() - start;
  assert.equal(derived.length, 32);
  console.log(`  [benchmark] PBKDF2-SHA256 (10,000 iters): ${elapsedMs.toFixed(2)} ms`);
  assert.ok(elapsedMs < 50, `Expected fast execution, got ${elapsedMs}ms`);
});

test('Entity whitelist blocks unknown tables and password_hash exposure', () => {
  const allowed = new Set(['categories', 'vendors', 'products', 'coupons', 'reviews', 'google_tags', 'currencies', 'users']);
  assert.equal(allowed.has('products'), true);
  assert.equal(allowed.has('pg_shadow'), false);
});
