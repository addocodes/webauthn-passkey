const { test } = require('node:test');
const assert = require('node:assert/strict');
const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { HonoAdapter } = require('../../src/adapters/HonoAdapter');

function makeCtx({ query = {}, body = {} } = {}) {
  return {
    req: {
      query: (k) => query[k],
      json: async () => body,
    },
    json: (data) => data,
  };
}

test('registerOptions returns JSON payload', async () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const a = new HonoAdapter(wa);
  const out = await a.registerOptions(makeCtx({ query: { username: 'Liora Addo' } }));
  assert.ok(out.challengeKey);
});

test('mount registers all four routes on Hono app', () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const routes = [];
  const app = {
    get(p) { routes.push(['get', p]); },
    post(p) { routes.push(['post', p]); },
  };
  new HonoAdapter(wa).mount(app);
  assert.equal(routes.length, 4);
});
