const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('events');
const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { NodeAdapter } = require('../../src/adapters/NodeAdapter');

function makeReq({ url = '/', method = 'GET', body = null } = {}) {
  const req = new EventEmitter();
  req.url = url;
  req.method = method;
  req.headers = { host: 'localhost:3000' };
  if (body) {
    process.nextTick(() => {
      req.emit('data', Buffer.from(JSON.stringify(body)));
      req.emit('end');
    });
  } else {
    process.nextTick(() => req.emit('end'));
  }
  return req;
}

function makeRes() {
  return {
    _status: 200,
    _body: null,
    _headers: {},
    writeHead(s, h) { this._status = s; this._headers = h; return this; },
    end(body) { this._body = body; },
    get json() { return this._body ? JSON.parse(this._body) : null; },
  };
}

test('handler returns false for non-API paths', async () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const handler = new NodeAdapter(wa).handler();
  const req = makeReq({ url: '/anything', method: 'GET' });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res._status, 200); // untouched
});

test('GET /api/register/options returns challenge', async () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const handler = new NodeAdapter(wa).handler();
  const req = makeReq({ url: '/api/register/options?username=Liora Addo' });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res._status, 200);
  const body = JSON.parse(res._body);
  assert.ok(body.challengeKey);
});

test('POST /api/register/verify with bad challengeKey → 400', async () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const handler = new NodeAdapter(wa).handler();
  const req = makeReq({
    url: '/api/register/verify',
    method: 'POST',
    body: { challengeKey: 'bogus', response: {} },
  });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res._status, 400);
});

test('custom basePath is respected', async () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const handler = new NodeAdapter(wa, { basePath: '/auth' }).handler();
  const req = makeReq({ url: '/auth/register/options?username=Liora Addo' });
  const res = makeRes();
  await handler(req, res);
  assert.ok(JSON.parse(res._body).challengeKey);
});

test('login/options with ghost user → 404', async () => {
  const wa = new WebAuthn({
    rpName: 'T', rpId: 'localhost', origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
  });
  const handler = new NodeAdapter(wa).handler();
  const req = makeReq({ url: '/api/login/options?username=ghost' });
  const res = makeRes();
  await handler(req, res);
  assert.equal(res._status, 404);
});
