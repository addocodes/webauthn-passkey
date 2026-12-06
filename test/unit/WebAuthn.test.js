const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { Core } = require('../../src/core/Core');
const {
  makeRegistrationResponse,
  makeAuthenticationResponse,
} = require('../fixtures/authenticator');

function makeWA(overrides = {}) {
  return new WebAuthn({
    rpName: 'Test App',
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
    ...overrides,
  });
}

test('constructor validates required fields', () => {
  assert.throws(() => new WebAuthn({}), /rpName, rpId, origin required/);
  assert.throws(
    () => new WebAuthn({ rpName: 'x', rpId: 'y', origin: 'z' }),
    /storage adapter required/
  );
});

test('generateRegistrationOptions returns challengeKey + publicKey', async () => {
  const wa = makeWA();
  const out = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  assert.ok(out.challengeKey);
  assert.ok(out.publicKey.challenge);
  assert.equal(out.publicKey.rp.id, 'localhost');
  assert.equal(out.publicKey.user.name, 'Liora Addo');
  assert.equal(out.publicKey.pubKeyCredParams[0].alg, -7);
});

test('generateRegistrationOptions throws without username', async () => {
  const wa = makeWA();
  await assert.rejects(() => wa.generateRegistrationOptions({}), /username required/);
});

test('generateRegistrationOptions reuses existing user id', async () => {
  const wa = makeWA();
  const first = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  const second = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  assert.equal(first.publicKey.user.id, second.publicKey.user.id);
});

test('generateRegistrationOptions persists a user record on first call', async () => {
  const wa = makeWA();
  assert.equal(await wa.storage.getUserByUsername('Liora Addo'), null);
  await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  const user = await wa.storage.getUserByUsername('Liora Addo');
  assert.ok(user);
  assert.equal(user.username, 'Liora Addo');
  assert.deepEqual(user.credentials, []);
});

test('generateRegistrationOptions honors explicit userId', async () => {
  const wa = makeWA();
  const fixed = crypto.randomBytes(16);
  const out = await wa.generateRegistrationOptions({ username: 'Liora Addo', userId: fixed });
  assert.equal(out.publicKey.user.id, Core.base64url.encode(fixed));
});

test('full registration flow succeeds', async () => {
  const wa = makeWA();
  const opts = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  const credentialId = crypto.randomBytes(16);
  const response = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: opts.publicKey.challenge,
    credentialId,
  });

  const result = await wa.verifyRegistration({
    challengeKey: opts.challengeKey,
    response,
    username: 'Liora Addo',
  });
  assert.equal(result.verified, true);
  assert.equal(result.username, 'Liora Addo');

  const user = await wa.storage.getUserByUsername('Liora Addo');
  assert.equal(user.credentials.length, 1);
});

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
  const opts = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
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
  const opts = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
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

test('generateLoginOptions throws for unknown user', async () => {
  const wa = makeWA();
  await assert.rejects(
    () => wa.generateLoginOptions({ username: 'nobody' }),
    /User not found/
  );
});

test('full registration + login flow succeeds', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);

  const regOpts = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'Liora Addo',
  });

  const loginOpts = await wa.generateLoginOptions({ username: 'Liora Addo' });
  const loginResp = makeAuthenticationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: loginOpts.publicKey.challenge,
    credentialId,
    privateKey: regResp._privateKey,
    counter: 1,
  });
  const result = await wa.verifyLogin({
    challengeKey: loginOpts.challengeKey,
    response: loginResp,
    username: 'Liora Addo',
  });
  assert.equal(result.verified, true);
});

test('verifyLogin rejects unknown credential id', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);
  const regOpts = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'Liora Addo',
  });

  const loginOpts = await wa.generateLoginOptions({ username: 'Liora Addo' });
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
        username: 'Liora Addo',
      }),
    /Credential not found/
  );
});

test('verifyLogin rejects bad signature', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);
  const regOpts = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'Liora Addo',
  });

  const loginOpts = await wa.generateLoginOptions({ username: 'Liora Addo' });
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
        username: 'Liora Addo',
      }),
    /Invalid signature/
  );
});

test('verifyLogin rejects counter regression', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);

  const regOpts = await wa.generateRegistrationOptions({ username: 'Liora Addo' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'Liora Addo',
  });
  const user = await wa.storage.getUserByUsername('Liora Addo');
  user.credentials[0].counter = 10;

  const loginOpts = await wa.generateLoginOptions({ username: 'Liora Addo' });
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
        username: 'Liora Addo',
      }),
    /Counter regression/
  );
});
