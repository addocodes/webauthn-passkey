const { test } = require('node:test');
const assert = require('node:assert/strict');
const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { FastifyAdapter } = require('../../src/adapters/FastifyAdapter');

function mockFastify() {
  const routes = {};
  return {
    routes,
    get(path, handler) { routes['GET ' + path] = handler; },
    post(path, handler) { routes['POST ' + path] = handler; },
  };
}

test('register adds all four routes', async () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const f = mockFastify();
  await new FastifyAdapter(wa).register(f);
  assert.deepEqual(Object.keys(f.routes).sort(), [
    'GET /login/options',
    'GET /register/options',
    'POST /login/verify',
    'POST /register/verify',
  ]);
});

test('GET /register/options returns challenge', async () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const f = mockFastify();
  await new FastifyAdapter(wa).register(f);
  const out = await f.routes['GET /register/options']({ query: { username: 'Liora Addo' } });
  assert.ok(out.challengeKey);
});
