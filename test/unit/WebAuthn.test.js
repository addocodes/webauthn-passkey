const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { WebAuthn } = require('../../src/WebAuthn');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');
const { Core } = require('../../src/core/Core');
const {
  makeRegistrationResponse,
  makeAuthenticationResponse,
  cborEncodeMap,
} = require('../fixtures/authenticator');

// ==================== helpers ====================

function makeWA(overrides = {}) {
  return new WebAuthn({
    rpName: 'Test App',
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
    ...overrides,
  });
}

/**
 * Build a CBOR-encoded attestationObject from an authData buffer.
 */
function buildAttestationObject(authData) {
  const encodeLength = (major, len) => {
    if (len < 24) return Buffer.from([(major << 5) | len]);
    if (len < 256) return Buffer.from([(major << 5) | 24, len]);
    if (len < 65536) {
      const b = Buffer.alloc(3);
      b[0] = (major << 5) | 25;
      b.writeUInt16BE(len, 1);
      return b;
    }
    const b = Buffer.alloc(5);
    b[0] = (major << 5) | 26;
    b.writeUInt32BE(len, 1);
    return b;
  };
  const t = (s) => {
    const b = Buffer.from(s);
    return Buffer.concat([encodeLength(3, b.length), b]);
  };
  const bb = (b) => Buffer.concat([encodeLength(2, b.length), b]);
  const entries = [
    [t('fmt'), t('none')],
    [t('attStmt'), Buffer.from([0xa0])],
    [t('authData'), bb(authData)],
  ];
  const parts = [encodeLength(5, entries.length)];
  for (const [k, v] of entries) parts.push(k, v);
  return Buffer.concat(parts);
}

/**
 * Build a full RSA (RS256) registration response.
 */
function makeRSARegistrationResponse({ rpId, origin, challenge, credentialId }) {
  const { publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = publicKey.export({ format: 'jwk' });
  const n = Buffer.from(jwk.n, 'base64url');
  const e = Buffer.from(jwk.e, 'base64url');

  const coseBuffer = cborEncodeMap([
    [1, 3],
    [3, -257],
    [-1, n],
    [-2, e],
  ]);

  const rpIdHash = Core.sha256(Buffer.from(rpId));
  const head = Buffer.alloc(37);
  rpIdHash.copy(head, 0);
  head[32] = 0x45; // UP + UV + AT
  head.writeUInt32BE(0, 33);
  const aaguid = Buffer.alloc(16);
  const credIdLen = Buffer.alloc(2);
  credIdLen.writeUInt16BE(credentialId.length, 0);
  const authData = Buffer.concat([head, aaguid, credIdLen, credentialId, coseBuffer]);

  const clientDataJSON = Buffer.from(
    JSON.stringify({ type: 'webauthn.create', challenge, origin })
  );

  const attObj = buildAttestationObject(authData);

  return {
    id: Core.base64url.encode(credentialId),
    rawId: Core.base64url.encode(credentialId),
    type: 'public-key',
    response: {
      clientDataJSON: Core.base64url.encode(clientDataJSON),
      attestationObject: Core.base64url.encode(attObj),
    },
    clientExtensionResults: {},
  };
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
  const out = await wa.generateRegistrationOptions({ username: 'alice' });
  assert.ok(out.challengeKey);
  assert.ok(out.publicKey.challenge);
  assert.equal(out.publicKey.rp.id, 'localhost');
  assert.equal(out.publicKey.user.name, 'alice');
});

test('generateRegistrationOptions advertises ES256 and RS256', async () => {
  const wa = makeWA();
  const out = await wa.generateRegistrationOptions({ username: 'alice' });
  const algs = out.publicKey.pubKeyCredParams.map((p) => p.alg);
  assert.ok(algs.includes(-7), 'ES256 (-7) must be present');
  assert.ok(algs.includes(-257), 'RS256 (-257) must be present');
});

test('generateRegistrationOptions throws without username', async () => {
  const wa = makeWA();
  await assert.rejects(() => wa.generateRegistrationOptions({}), /username required/);
});

test('generateRegistrationOptions reuses existing user id', async () => {
  const wa = makeWA();
  const first = await wa.generateRegistrationOptions({ username: 'alice' });
  const second = await wa.generateRegistrationOptions({ username: 'alice' });
  assert.equal(first.publicKey.user.id, second.publicKey.user.id);
});

test('generateRegistrationOptions persists a user record on first call', async () => {
  const wa = makeWA();
  assert.equal(await wa.storage.getUserByUsername('alice'), null);
  await wa.generateRegistrationOptions({ username: 'alice' });
  const user = await wa.storage.getUserByUsername('alice');
  assert.ok(user);
  assert.equal(user.username, 'alice');
  assert.deepEqual(user.credentials, []);
});

test('generateRegistrationOptions honors explicit userId', async () => {
  const wa = makeWA();
  const fixed = crypto.randomBytes(16);
  const out = await wa.generateRegistrationOptions({ username: 'alice', userId: fixed });
  assert.equal(out.publicKey.user.id, Core.base64url.encode(fixed));
});

// ==================== verifyRegistration — EC ====================

test('full EC registration flow succeeds', async () => {
  const wa = makeWA();
  const opts = await wa.generateRegistrationOptions({ username: 'alice' });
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
    username: 'alice',
  });
  assert.equal(result.verified, true);
  assert.equal(result.username, 'alice');

  const user = await wa.storage.getUserByUsername('alice');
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
  const opts = await wa.generateRegistrationOptions({ username: 'alice' });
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
  const opts = await wa.generateRegistrationOptions({ username: 'alice' });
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

// ==================== verifyRegistration — RSA ====================

test('verifyRegistration accepts RSA (RS256) registration', async () => {
  const wa = makeWA();
  const opts = await wa.generateRegistrationOptions({ username: 'rsa-user' });

  const credentialId = crypto.randomBytes(16);
  const response = makeRSARegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: opts.publicKey.challenge,
    credentialId,
  });

  const result = await wa.verifyRegistration({
    challengeKey: opts.challengeKey,
    response,
    username: 'rsa-user',
  });

  assert.equal(result.verified, true);
  assert.equal(result.username, 'rsa-user');

  const user = await wa.storage.getUserByUsername('rsa-user');
  assert.equal(user.credentials.length, 1);
  assert.equal(
    crypto.createPublicKey({ key: user.credentials[0].publicKey, format: 'der', type: 'spki' })
      .asymmetricKeyType,
    'rsa'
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

// ==================== verifyLogin — EC ====================

test('full EC registration + login flow succeeds', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);

  const regOpts = await wa.generateRegistrationOptions({ username: 'alice' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'alice',
  });

  const loginOpts = await wa.generateLoginOptions({ username: 'alice' });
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
    username: 'alice',
  });
  assert.equal(result.verified, true);
});

test('verifyLogin rejects unknown credential id', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);
  const regOpts = await wa.generateRegistrationOptions({ username: 'alice' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'alice',
  });

  const loginOpts = await wa.generateLoginOptions({ username: 'alice' });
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
        username: 'alice',
      }),
    /Credential not found/
  );
});

test('verifyLogin rejects bad signature', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);
  const regOpts = await wa.generateRegistrationOptions({ username: 'alice' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'alice',
  });

  const loginOpts = await wa.generateLoginOptions({ username: 'alice' });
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
        username: 'alice',
      }),
    /Invalid signature/
  );
});

test('verifyLogin rejects counter regression', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);

  const regOpts = await wa.generateRegistrationOptions({ username: 'alice' });
  const regResp = makeRegistrationResponse({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: regOpts.publicKey.challenge,
    credentialId,
  });
  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    response: regResp,
    username: 'alice',
  });
  const user = await wa.storage.getUserByUsername('alice');
  user.credentials[0].counter = 10;

  const loginOpts = await wa.generateLoginOptions({ username: 'alice' });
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
        username: 'alice',
      }),
    /Counter regression/
  );
});

// ==================== verifyLogin — RSA ====================

test('full RSA registration + login flow succeeds', async () => {
  const wa = makeWA();

  // --- Register with RSA ---
  const { publicKey: rsaPub, privateKey: rsaPriv } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const jwk = rsaPub.export({ format: 'jwk' });
  const n = Buffer.from(jwk.n, 'base64url');
  const e = Buffer.from(jwk.e, 'base64url');

  const credentialId = crypto.randomBytes(16);
  const coseBuffer = cborEncodeMap([
    [1, 3],
    [3, -257],
    [-1, n],
    [-2, e],
  ]);

  const regOpts = await wa.generateRegistrationOptions({ username: 'rsa-bob' });
  const rpIdHash = Core.sha256(Buffer.from('localhost'));
  const regHead = Buffer.alloc(37);
  rpIdHash.copy(regHead, 0);
  regHead[32] = 0x45;
  regHead.writeUInt32BE(0, 33);
  const aaguid = Buffer.alloc(16);
  const credIdLen = Buffer.alloc(2);
  credIdLen.writeUInt16BE(credentialId.length, 0);
  const regAuthData = Buffer.concat([regHead, aaguid, credIdLen, credentialId, coseBuffer]);

  const regClientData = Buffer.from(
    JSON.stringify({
      type: 'webauthn.create',
      challenge: regOpts.publicKey.challenge,
      origin: 'http://localhost:3000',
    })
  );

  const regResult = await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    username: 'rsa-bob',
    response: {
      id: Core.base64url.encode(credentialId),
      rawId: Core.base64url.encode(credentialId),
      type: 'public-key',
      response: {
        clientDataJSON: Core.base64url.encode(regClientData),
        attestationObject: Core.base64url.encode(buildAttestationObject(regAuthData)),
      },
      clientExtensionResults: {},
    },
  });
  assert.equal(regResult.verified, true);

  // --- Login with RSA ---
  const loginOpts = await wa.generateLoginOptions({ username: 'rsa-bob' });

  const loginAuthData = Buffer.alloc(37);
  rpIdHash.copy(loginAuthData, 0);
  loginAuthData[32] = 0x01;
  loginAuthData.writeUInt32BE(1, 33);

  const loginClientData = Buffer.from(
    JSON.stringify({
      type: 'webauthn.get',
      challenge: loginOpts.publicKey.challenge,
      origin: 'http://localhost:3000',
    })
  );

  const signedData = Buffer.concat([loginAuthData, Core.sha256(loginClientData)]);
  const signature = crypto.sign('sha256', signedData, rsaPriv);

  const loginResult = await wa.verifyLogin({
    challengeKey: loginOpts.challengeKey,
    username: 'rsa-bob',
    response: {
      id: Core.base64url.encode(credentialId),
      rawId: Core.base64url.encode(credentialId),
      type: 'public-key',
      response: {
        clientDataJSON: Core.base64url.encode(loginClientData),
        authenticatorData: Core.base64url.encode(loginAuthData),
        signature: Core.base64url.encode(signature),
        userHandle: null,
      },
      clientExtensionResults: {},
    },
  });

  assert.equal(loginResult.verified, true);
  assert.equal(loginResult.username, 'rsa-bob');
});

test('verifyLogin rejects bad RSA signature', async () => {
  const wa = makeWA();
  const credentialId = crypto.randomBytes(16);

  // Register with RSA
  const { publicKey: rsaPub } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = rsaPub.export({ format: 'jwk' });
  const n = Buffer.from(jwk.n, 'base64url');
  const e = Buffer.from(jwk.e, 'base64url');

  const coseBuffer = cborEncodeMap([
    [1, 3],
    [3, -257],
    [-1, n],
    [-2, e],
  ]);

  const regOpts = await wa.generateRegistrationOptions({ username: 'rsa-bad' });
  const rpIdHash = Core.sha256(Buffer.from('localhost'));
  const regHead = Buffer.alloc(37);
  rpIdHash.copy(regHead, 0);
  regHead[32] = 0x45;
  regHead.writeUInt32BE(0, 33);
  const aaguid = Buffer.alloc(16);
  const credIdLen = Buffer.alloc(2);
  credIdLen.writeUInt16BE(credentialId.length, 0);
  const regAuthData = Buffer.concat([regHead, aaguid, credIdLen, credentialId, coseBuffer]);

  const regClientData = Buffer.from(
    JSON.stringify({
      type: 'webauthn.create',
      challenge: regOpts.publicKey.challenge,
      origin: 'http://localhost:3000',
    })
  );

  await wa.verifyRegistration({
    challengeKey: regOpts.challengeKey,
    username: 'rsa-bad',
    response: {
      id: Core.base64url.encode(credentialId),
      rawId: Core.base64url.encode(credentialId),
      type: 'public-key',
      response: {
        clientDataJSON: Core.base64url.encode(regClientData),
        attestationObject: Core.base64url.encode(buildAttestationObject(regAuthData)),
      },
      clientExtensionResults: {},
    },
  });

  // Login with a DIFFERENT RSA private key
  const { privateKey: wrongPriv } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const loginOpts = await wa.generateLoginOptions({ username: 'rsa-bad' });

  const loginAuthData = Buffer.alloc(37);
  rpIdHash.copy(loginAuthData, 0);
  loginAuthData[32] = 0x01;
  loginAuthData.writeUInt32BE(1, 33);

  const loginClientData = Buffer.from(
    JSON.stringify({
      type: 'webauthn.get',
      challenge: loginOpts.publicKey.challenge,
      origin: 'http://localhost:3000',
    })
  );

  const signedData = Buffer.concat([loginAuthData, Core.sha256(loginClientData)]);
  const signature = crypto.sign('sha256', signedData, wrongPriv);

  await assert.rejects(
    () =>
      wa.verifyLogin({
        challengeKey: loginOpts.challengeKey,
        username: 'rsa-bad',
        response: {
          id: Core.base64url.encode(credentialId),
          rawId: Core.base64url.encode(credentialId),
          type: 'public-key',
          response: {
            clientDataJSON: Core.base64url.encode(loginClientData),
            authenticatorData: Core.base64url.encode(loginAuthData),
            signature: Core.base64url.encode(signature),
            userHandle: null,
          },
          clientExtensionResults: {},
        },
      }),
    /Invalid signature/
  );
});
