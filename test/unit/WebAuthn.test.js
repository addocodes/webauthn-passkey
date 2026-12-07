const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { Core } = require('../../src/core/Core');
const {
  makeRegistrationResponse,
  makeAuthenticationResponse,
  makeP256Credential,
  makeP384Credential,
  makeRSACredential,
  makeEdDSACredential,
} = require('../fixtures/authenticator');

function makeWA(overrides = {}) {
  return new WebAuthn({
    rpName: 'Liora Addo',
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
    ...overrides,
  });
}

// ==================== constructor ====================

test('constructor validates required fields', () => {
  assert.throws(() => new WebAuthn({}), /rpName, rpId, origin required/);
  assert.throws(
    () => new WebAuthn({ rpName: 'x', rpId: 'y', origin: 'z' }),
    /storage adapter required/
  );
});

// ==================== generateRegistrationOptions ====================

test('generateRegistrationOptions returns challengeKey + publicKey', async () => {
  const wa = makeWA();
  const out = await wa.generateRegistrationOptions({ username: 'liora' });
  assert.ok(out.challengeKey);
  assert.ok(out.publicKey.challenge);
  assert.equal(out.publicKey.rp.id, 'localhost');
  assert.equal(out.publicKey.user.name, 'liora');
});

test('generateRegistrationOptions advertises all four algorithms', async () => {
  const wa = makeWA();
  const out = await wa.generateRegistrationOptions({ username: 'liora' });
  const algs = out.publicKey.pubKeyCredParams.map((p) => p.alg);
  assert.ok(algs.includes(-7), 'ES256 (-7) must be present');
  assert.ok(algs.includes(-257), 'RS256 (-257) must be present');
  assert.ok(algs.includes(-35), 'ES384 (-35) must be present');
  assert.ok(algs.includes(-8), 'EdDSA (-8) must be present');
});

test('generateRegistrationOptions throws without username', async () => {
  const wa = makeWA();
  await assert.rejects(() => wa.generateRegistrationOptions({}), /username required/);
});

test('generateRegistrationOptions reuses existing user id', async () => {
  const wa = makeWA();
  const first = await wa.generateRegistrationOptions({ username: 'liora' });
  const second = await wa.generateRegistrationOptions({ username: 'liora' });
  assert.equal(first.publicKey.user.id, second.publicKey.user.id);
});

test('generateRegistrationOptions persists a user record on first call', async () => {
  const wa = makeWA();
  assert.equal(await wa.storage.getUserByUsername('liora'), null);
  await wa.generateRegistrationOptions({ username: 'liora' });
  const user = await wa.storage.getUserByUsername('liora');
  assert.ok(user);
  assert.equal(user.username, 'liora');
  assert.deepEqual(user.credentials, []);
});

test('generateRegistrationOptions honors explicit userId', async () => {
  const wa = makeWA();
  const fixed = crypto.randomBytes(16);
  const out = await wa.generateRegistrationOptions({ username: 'liora', userId: fixed });
  assert.equal(out.publicKey.user.id, Core.base64url.encode(fixed));
});

// ==================== Full flows — one per algorithm ====================

function buildFullFlow(credentialFactory, alg) {
  return async () => {
    const wa = makeWA();
    const credential = credentialFactory();
    const credentialId = crypto.randomBytes(16);

    // Register
    const regOpts = await wa.generateRegistrationOptions({ username: 'liora' });
    const regResp = makeRegistrationResponse({
      rpId: 'localhost',
      origin: 'http://localhost:3000',
      challenge: regOpts.publicKey.challenge,
      credentialId,
      credential,
    });
    const regResult = await wa.verifyRegistration({
      challengeKey: regOpts.challengeKey,
      response: regResp,
      username: 'liora',
    });
    assert.equal(regResult.verified, true);

    // Login
    const loginOpts = await wa.generateLoginOptions({ username: 'liora' });
    const loginResp = makeAuthenticationResponse({
      rpId: 'localhost',
      origin: 'http://localhost:3000',
      challenge: loginOpts.publicKey.challenge,
      credentialId,
      privateKey: credential.privateKey,
      counter: 1,
      alg,
    });
    const loginResult = await wa.verifyLogin({
      challengeKey: loginOpts.challengeKey,
      response: loginResp,
      username: 'liora',
    });
    assert.equal(loginResult.verified, true);
    assert.equal(loginResult.username, 'liora');
  };
}

test('full ES256 registration + login flow succeeds', buildFullFlow(makeP256Credential, -7));
test('full ES384 registration + login flow succeeds', buildFullFlow(makeP384Credential, -35));
test('full RS256 registration + login flow succeeds', buildFullFlow(makeRSACredential, -257));
test('full EdDSA registration + login flow succeeds', buildFullFlow(makeEdDSACredential, -8));

// ==================== verifyRegistration — errors ====================

test('verifyRegistration rejects unknown challengeKey', async () => {
  const wa = makeWA();
  const response = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: 'fake',
    credentialId: crypto.randomBytes(16),
  });
  await assert.rejects(
    () => wa.verifyRegistration({ challengeKey: 'nope', response }),
    /Challenge missing or expired/
  );
});

test('verifyRegistration rejects wrong origin', async () => {
  const wa = makeWA();
  const opts = await wa.generateRegistrationOptions({ username: 'liora' });
  const response = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://evil.com',
    challenge: opts.publicKey.challenge,
    credentialId: crypto.randomBytes(16),
  });
  await assert.rejects(
    () => wa.verifyRegistration({ challengeKey: opts.challengeKey, response }),
    /Origin mismatch/
  );
});

test('verifyRegistration rejects wrong rpId', async () => {
  const wa = makeWA();
  const opts = await wa.generateRegistrationOptions({ username: 'liora' });
  const response = makeRegistrationResponse({
    rpId: 'evil.com',
    origin: 'http://localhost:3000',
    challenge: opts.publicKey.challenge,
    credentialId: crypto.randomBytes(16),
  });
  await assert.rejects(
    () => wa.verifyRegistration({ challengeKey: opts.challengeKey, response }),
    /RP ID hash mismatch/
  );
});

// ==================== generateLoginOptions ====================

test('generateLoginOptions throws for unknown user', async () => {
  const wa = makeWA();
  await assert.rejects(
    () => wa.generateLoginOptions({ username: 'nobody' }),
    /User not found/
  );
});

// ==================== verifyLogin — errors ====================

test('verifyLogin rejects unknown credential id', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);
  const regOpts = await wa.generateRegistrationOptions({ username: 'liora' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'liora',
  });

  const loginOpts = await wa.generateLoginOptions({ username: 'liora' });
  const loginResp = makeAuthenticationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: loginOpts.publicKey.challenge,
    credentialId: crypto.randomBytes(16),
    privateKey: regResp._privateKey,
    counter: 1,
  });
  await assert.rejects(
    () =>
      wa.verifyLogin({
        challengeKey: loginOpts.challengeKey,
        response: loginResp,
        username: 'liora',
      }),
    /Credential not found/
  );
});

test('verifyLogin rejects bad ES256 signature', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);
  const regOpts = await wa.generateRegistrationOptions({ username: 'liora' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'liora',
  });

  const loginOpts = await wa.generateLoginOptions({ username: 'liora' });
  const loginResp = makeAuthenticationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: loginOpts.publicKey.challenge,
    credentialId,
    privateKey: crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey,
    counter: 1,
  });
  await assert.rejects(
    () =>
      wa.verifyLogin({
        challengeKey: loginOpts.challengeKey,
        response: loginResp,
        username: 'liora',
      }),
    /Invalid signature/
  );
});

test('verifyLogin rejects counter regression', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);

  const regOpts = await wa.generateRegistrationOptions({ username: 'liora' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'liora',
  });
  const user = await wa.storage.getUserByUsername('liora');
  user.credentials[0].counter = 10;

  const loginOpts = await wa.generateLoginOptions({ username: 'liora' });
  const loginResp = makeAuthenticationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: loginOpts.publicKey.challenge,
    credentialId,
    privateKey: regResp._privateKey,
    counter: 5,
  });
  await assert.rejects(
    () =>
      wa.verifyLogin({
        challengeKey: loginOpts.challengeKey,
        response: loginResp,
        username: 'liora',
      }),
    /Counter regression/
  );
});
