const { test } = require('node:test');
const assert = require('node:assert/strict');
const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { ExpressAdapter } = require('../../src/adapters/ExpressAdapter');

function makeAdapter() {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  return new ExpressAdapter(wa);
}

// Minimal express-like req/res stubs
function mockReq({ query = {}, body = {} } = {}) {
  return { query, body };
}
function mockRes() {
  const res = {
    _status: 200,
    _body: null,
    status(s) { this._status = s; return this; },
    json(b) { this._body = b; return this; },
  };
  return res;
}

test('registerOptions returns challenge', async () => {
  const a = makeAdapter();
  const res = mockRes();
  await a.registerOptions(mockReq({ query: { username: 'Liora Addo' } }), res, () => {});
  assert.ok(res._body.challengeKey);
  assert.ok(res._body.publicKey.challenge);
});

test('registerVerify with bad challenge calls next()', async () => {
  const a = makeAdapter();
  let nextErr;
  await a.registerVerify(
    mockReq({ body: { challengeKey: 'bogus', response: {} } }),
    mockRes(),
    (e) => { nextErr = e; }
  );
  assert.ok(nextErr);
});

test('loginOptions forwards error to next()', async () => {
  const a = makeAdapter();
  let nextErr;
  await a.loginOptions(mockReq({ query: { username: 'ghost' } }), mockRes(), (e) => { nextErr = e; });
  assert.ok(nextErr);
});

test('router mounts all four routes', () => {
  const a = makeAdapter();
  const routes = [];
  const express = {
    Router() {
      return {
        get(path) { routes.push(['get', path]); },
        post(path) { routes.push(['post', path]); },
      };
    },
  };
  a.router(express, '/auth');
  assert.deepEqual(routes.map((r) => r[1]), [
    '/auth/register/options',
    '/auth/register/verify',
    '/auth/login/options',
    '/auth/login/verify',
  ]);
});

test('constructor rejects missing WebAuthn', () => {
  assert.throws(() => new ExpressAdapter(null), /WebAuthn instance required/);
});
