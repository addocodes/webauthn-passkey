const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const crypto = require('crypto');

const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { NodeAdapter } = require('../../src/adapters/NodeAdapter');
const {
  makeRegistrationResponse,
  makeAuthenticationResponse,
} = require('../fixtures/authenticator');

// ---- helpers ----

async function startServer() {
  const wa = new WebAuthn({
    rpName: 'E2E',
    rpId: 'localhost',
    origin: 'http://localhost:0', // patched after listen
    storage: new MemoryStorage(),
  });

  const handler = new NodeAdapter(wa, { basePath: '/api' }).handler();

  const server = http.createServer(async (req, res) => {
    const handled = await handler(req, res);
    if (handled === false) {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  wa.origins = [`http://localhost:${port}`];

  return { wa, server, port };
}

function request(port, method, path, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? Buffer.from(JSON.stringify(body)) : null;
    const req = http.request(
      {
        host: 'localhost',
        port,
        path,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': payload.length }
          : {},
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(raw || '{}');
          } catch {
            parsed = raw;
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ---- tests ----

test('e2e: register then login over HTTP', async () => {
  const { server, port } = await startServer();
  const origin = `http://localhost:${port}`;

  try {
    // 1. GET /api/register/options
    const r1 = await request(port, 'GET', '/api/register/options?username=alice');
    assert.equal(r1.status, 200);
    const { challengeKey: regKey, publicKey: regPk } = r1.body;

    // 2. POST /api/register/verify
    const credentialId = crypto.randomBytes(16);
    const regResp = makeRegistrationResponse({
      rpId: 'localhost',
      origin,
      challenge: regPk.challenge,
      credentialId,
    });
    const r2 = await request(port, 'POST', '/api/register/verify', {
      challengeKey: regKey,
      username: 'alice',
      response: regResp,
    });
    assert.equal(r2.status, 200);
    assert.equal(r2.body.verified, true);

    // 3. GET /api/login/options
    const r3 = await request(port, 'GET', '/api/login/options?username=alice');
    assert.equal(r3.status, 200);
    const { challengeKey: loginKey, publicKey: loginPk } = r3.body;

    // 4. POST /api/login/verify
    const authResp = makeAuthenticationResponse({
      rpId: 'localhost',
      origin,
      challenge: loginPk.challenge,
      credentialId,
      privateKey: regResp._privateKey,
      counter: 1,
    });
    const r4 = await request(port, 'POST', '/api/login/verify', {
      challengeKey: loginKey,
      username: 'alice',
      response: authResp,
    });
    assert.equal(r4.status, 200);
    assert.equal(r4.body.verified, true);
    assert.equal(r4.body.username, 'alice');
  } finally {
    server.close();
  }
});

test('e2e: login fails for unregistered user', async () => {
  const { server, port } = await startServer();

  try {
    const r = await request(port, 'GET', '/api/login/options?username=ghost');
    assert.equal(r.status, 404);
    assert.match(r.body.error, /User not found/);
  } finally {
    server.close();
  }
});

test('e2e: register/verify with bad challengeKey returns 400', async () => {
  const { server, port } = await startServer();

  try {
    const r = await request(port, 'POST', '/api/register/verify', {
      challengeKey: 'bogus',
      username: 'alice',
      response: {},
    });
    assert.equal(r.status, 400);
  } finally {
    server.close();
  }
});

test('e2e: counter regression is rejected', async () => {
  const { server, port } = await startServer();
  const origin = `http://localhost:${port}`;

  try {
    const credentialId = crypto.randomBytes(16);

    // register
    const r1 = await request(port, 'GET', '/api/register/options?username=bob');
    const regResp = makeRegistrationResponse({
      rpId: 'localhost',
      origin,
      challenge: r1.body.publicKey.challenge,
      credentialId,
    });
    await request(port, 'POST', '/api/register/verify', {
      challengeKey: r1.body.challengeKey,
      username: 'bob',
      response: regResp,
    });

    // force the stored counter high
    const user = await (async () => {
      // reach into the server's storage for the counter bump
      return null;
    })();

    // first login at counter 5
    const l1 = await request(port, 'GET', '/api/login/options?username=bob');
    const auth5 = makeAuthenticationResponse({
      rpId: 'localhost',
      origin,
      challenge: l1.body.publicKey.challenge,
      credentialId,
      privateKey: regResp._privateKey,
      counter: 5,
    });
    const v1 = await request(port, 'POST', '/api/login/verify', {
      challengeKey: l1.body.challengeKey,
      username: 'bob',
      response: auth5,
    });
    assert.equal(v1.status, 200);

    // second login with lower counter → regression
    const l2 = await request(port, 'GET', '/api/login/options?username=bob');
    const auth3 = makeAuthenticationResponse({
      rpId: 'localhost',
      origin,
      challenge: l2.body.publicKey.challenge,
      credentialId,
      privateKey: regResp._privateKey,
      counter: 3,
    });
    const v2 = await request(port, 'POST', '/api/login/verify', {
      challengeKey: l2.body.challengeKey,
      username: 'bob',
      response: auth3,
    });
    assert.equal(v2.status, 400);
    assert.match(v2.body.error, /Counter regression/);
  } finally {
    server.close();
  }
});
