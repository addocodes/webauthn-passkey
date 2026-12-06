const { test } = require('node:test');
const assert = require('node:assert/strict');
const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { KoaAdapter } = require('../../src/adapters/KoaAdapter');

function makeKoa() {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  return new KoaAdapter(wa);
}

test('registerOptions sets ctx.body', async () => {
  const a = makeKoa();
  const ctx = { query: { username: 'Liora Addo' } };
  await a.registerOptions(ctx);
  assert.ok(ctx.body.challengeKey);
});

test('loginOptions propagates errors', async () => {
  const a = makeKoa();
  const ctx = { query: { username: 'ghost' } };
  await assert.rejects(() => a.loginOptions(ctx), /User not found/);
});

test('mount registers all four routes on router', () => {
  const a = makeKoa();
  const routes = [];
  const router = {
    get(p) { routes.push(['get', p]); return this; },
    post(p) { routes.push(['post', p]); return this; },
  };
  a.mount(router, '/auth');
  assert.equal(routes.length, 4);
  assert.ok(routes.some(([m, p]) => m === 'get' && p === '/auth/register/options'));
  assert.ok(routes.some(([m, p]) => m === 'post' && p === '/auth/login/verify'));
});
