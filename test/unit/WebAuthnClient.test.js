const { test, before } = require('node:test');
const assert = require('node:assert/strict');

// ---- browser shims ----
global.atob = (s) => Buffer.from(s, 'base64').toString('binary');
global.btoa = (s) => Buffer.from(s, 'binary').toString('base64');

// ---- load ESM module via dynamic import ----
let WebAuthnClient;

before(async () => {
  ({ WebAuthnClient } = await import('../../src/frontend/WebAuthnClient.js'));
});

// ---- helper: install a mock navigator.credentials safely ----
// In Node >= 21, `navigator` is a read-only global getter, so plain
// `global.navigator = {...}` is silently ignored. defineProperty overrides it.
function installNavigator(credentials) {
  Object.defineProperty(globalThis, 'navigator', {
    value: { credentials },
    writable: true,
    configurable: true,
  });
}

function restoreNavigator() {
  // Leave the global in place; individual tests overwrite it. This prevents
  // cross-test pollution if one test forgets to reset.
}

// ---- tests ----

test('prepareRegistration decodes challenge and user.id', () => {
  const pk = {
    challenge: 'aGVsbG8',
    user: { id: 'AAEC', name: 'Liora Addo', displayName: 'Liora Addo' },
    excludeCredentials: [{ id: 'AAAA' }],
  };
  const out = WebAuthnClient.prepareRegistration(pk);
  assert.ok(out.challenge instanceof ArrayBuffer);
  assert.ok(out.user.id instanceof ArrayBuffer);
  assert.ok(out.excludeCredentials[0].id instanceof ArrayBuffer);
});

test('prepareLogin decodes challenge and allowCredentials', () => {
  const pk = { challenge: 'aGVsbG8', allowCredentials: [{ id: 'AAAA' }] };
  const out = WebAuthnClient.prepareLogin(pk);
  assert.ok(out.challenge instanceof ArrayBuffer);
  assert.ok(out.allowCredentials[0].id instanceof ArrayBuffer);
});

test('serializeRegistration produces base64url JSON', () => {
  const fakeCred = {
    id: 'abc',
    rawId: new Uint8Array([1, 2, 3]).buffer,
    type: 'public-key',
    response: {
      clientDataJSON: new Uint8Array([4, 5]).buffer,
      attestationObject: new Uint8Array([6, 7]).buffer,
    },
    getClientExtensionResults: () => ({}),
  };
  const out = WebAuthnClient.serializeRegistration(fakeCred);
  assert.equal(out.id, 'abc');
  assert.equal(out.rawId, 'AQID');
  assert.equal(out.response.clientDataJSON, 'BAU');
  assert.equal(out.response.attestationObject, 'Bgc');
});

test('serializeLogin includes userHandle', () => {
  const fakeCred = {
    id: 'x',
    rawId: new Uint8Array([9]).buffer,
    type: 'public-key',
    response: {
      clientDataJSON: new Uint8Array([1]).buffer,
      authenticatorData: new Uint8Array([2]).buffer,
      signature: new Uint8Array([3]).buffer,
      userHandle: new Uint8Array([4]).buffer,
    },
    getClientExtensionResults: () => ({}),
  };
  const out = WebAuthnClient.serializeLogin(fakeCred);
  assert.equal(out.response.userHandle, 'BA');
});

test('serializeLogin handles null userHandle', () => {
  const fakeCred = {
    id: 'x',
    rawId: new Uint8Array([9]).buffer,
    type: 'public-key',
    response: {
      clientDataJSON: new Uint8Array([1]).buffer,
      authenticatorData: new Uint8Array([2]).buffer,
      signature: new Uint8Array([3]).buffer,
      userHandle: null,
    },
    getClientExtensionResults: () => ({}),
  };
  const out = WebAuthnClient.serializeLogin(fakeCred);
  assert.equal(out.response.userHandle, null);
});

test('client.register happy path calls transport twice', async () => {
  installNavigator({
    create: async () => ({
      id: 'cred',
      rawId: new Uint8Array([1]).buffer,
      type: 'public-key',
      response: {
        clientDataJSON: new Uint8Array([2]).buffer,
        attestationObject: new Uint8Array([3]).buffer,
      },
      getClientExtensionResults: () => ({}),
    }),
  });

  const calls = [];
  global.fetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: true,
      status: 200,
      json: async () =>
        init?.method === 'GET'
          ? { challengeKey: 'K', publicKey: { challenge: 'C', user: { id: 'AA' } } }
          : { verified: true, username: 'Liora Addo' },
    };
  };

  const c = new WebAuthnClient({
    endpoints: {
      registerOptions: (u) => `/api/register/options?username=${u}`,
      registerVerify: () => '/api/register/verify',
      loginOptions: () => '',
      loginVerify: () => '',
    },
  });

  const result = await c.register('Liora Addo');
  assert.equal(result.verified, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].init.method, 'GET');
  assert.equal(calls[1].init.method, 'POST');
});

test('client.login happy path calls transport twice', async () => {
  installNavigator({
    get: async () => ({
      id: 'cred',
      rawId: new Uint8Array([1]).buffer,
      type: 'public-key',
      response: {
        clientDataJSON: new Uint8Array([2]).buffer,
        authenticatorData: new Uint8Array([3]).buffer,
        signature: new Uint8Array([4]).buffer,
        userHandle: null,
      },
      getClientExtensionResults: () => ({}),
    }),
  });

  const calls = [];
  global.fetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: true,
      status: 200,
      json: async () =>
        init?.method === 'GET'
          ? { challengeKey: 'K', publicKey: { challenge: 'C', allowCredentials: [] } }
          : { verified: true, username: 'Liora Addo' },
    };
  };

  const c = new WebAuthnClient({
    endpoints: {
      registerOptions: () => '',
      registerVerify: () => '',
      loginOptions: (u) => `/api/login/options?username=${u}`,
      loginVerify: () => '/api/login/verify',
    },
  });

  const result = await c.login('Liora Addo');
  assert.equal(result.verified, true);
  assert.equal(calls.length, 2);
});

test('client.login throws on non-ok HTTP', async () => {
  installNavigator({ get: async () => null });
  global.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: 'Unauthorized' }),
  });

  const c = new WebAuthnClient({
    endpoints: {
      registerOptions: () => '',
      registerVerify: () => '',
      loginOptions: () => '/x',
      loginVerify: () => '',
    },
  });

  await assert.rejects(() => c.login('Liora Addo'), /Unauthorized/);
});

test('constructor throws without endpoints', () => {
  assert.throws(() => new WebAuthnClient({}), /endpoints required/);
});

test('custom transport is used when provided', async () => {
  installNavigator({
    create: async () => ({
      id: 'c',
      rawId: new Uint8Array([1]).buffer,
      type: 'public-key',
      response: {
        clientDataJSON: new Uint8Array([2]).buffer,
        attestationObject: new Uint8Array([3]).buffer,
      },
      getClientExtensionResults: () => ({}),
    }),
  });

  let transportCalls = 0;
  const transport = async (url, init) => {
    transportCalls++;
    return init?.method === 'GET'
      ? { challengeKey: 'K', publicKey: { challenge: 'C', user: { id: 'AA' } } }
      : { verified: true, username: 'Liora Addo' };
  };

  const c = new WebAuthnClient({
    endpoints: {
      registerOptions: () => '',
      registerVerify: () => '',
      loginOptions: () => '',
      loginVerify: () => '',
    },
    transport,
  });

  await c.register('Liora Addo');
  assert.equal(transportCalls, 2);
});
