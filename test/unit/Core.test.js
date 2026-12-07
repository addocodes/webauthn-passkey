const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { Core } = require('../../src/core/Core');
const { Base64Url } = require('../../src/core/Base64Url');
const {
  makeP256Credential,
  makeAuthData,
  makeClientData,
} = require('../fixtures/authenticator');

// ==================== randomChallenge ====================

test('Core.randomChallenge returns 43-char base64url', () => {
  const c = Core.randomChallenge();
  assert.match(c, /^[A-Za-z0-9_-]{43}$/);
});

test('Core.randomChallenge produces unique values', () => {
  const set = new Set();
  for (let i = 0; i < 100; i++) set.add(Core.randomChallenge());
  assert.equal(set.size, 100);
});

// ==================== sha256 ====================

test('Core.sha256 matches crypto', () => {
  const data = Buffer.from('test');
  const expected = crypto.createHash('sha256').update(data).digest();
  assert.deepEqual(Core.sha256(data), expected);
});

// ==================== verifySignature — EC (ES256) ====================

test('Core.verifySignature accepts valid EC signature', () => {
  const { privateKey, spki } = makeP256Credential();
  const data = Buffer.from('hello');
  const sig = crypto.sign('sha256', data, { key: privateKey, dsaEncoding: 'der' });
  assert.equal(Core.verifySignature(spki, sig, data), true);
});

test('Core.verifySignature rejects invalid EC signature', () => {
  const { privateKey, spki } = makeP256Credential();
  const sig = crypto.sign('sha256', Buffer.from('hello'), {
    key: privateKey,
    dsaEncoding: 'der',
  });
  assert.equal(Core.verifySignature(spki, sig, Buffer.from('tampered')), false);
});

// ==================== verifySignature — RSA (RS256) ====================

test('Core.verifySignature accepts valid RSA signature', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const spki = publicKey.export({ format: 'der', type: 'spki' });

  const data = Buffer.from('hello rsa');
  const sig = crypto.sign('sha256', data, privateKey);

  assert.equal(Core.verifySignature(spki, sig, data), true);
});

test('Core.verifySignature rejects invalid RSA signature', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const spki = publicKey.export({ format: 'der', type: 'spki' });

  const sig = crypto.sign('sha256', Buffer.from('hello'), privateKey);
  assert.equal(Core.verifySignature(spki, sig, Buffer.from('tampered')), false);
});

test('Core.verifySignature rejects cross-algorithm signature (RSA sig with EC key)', () => {
  const { publicKey: ecPub } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const ecSpki = ecPub.export({ format: 'der', type: 'spki' });

  const { privateKey: rsaPriv } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const rsaSig = crypto.sign('sha256', Buffer.from('hello'), rsaPriv);

  assert.equal(Core.verifySignature(ecSpki, rsaSig, Buffer.from('hello')), false);
});

// ==================== verifyClientData ====================

test('Core.verifyClientData accepts matching fields', () => {
  const cd = makeClientData({
    type: 'webauthn.create',
    challenge: 'abc123',
    origin: 'http://localhost:3000',
  });
  const b64 = Base64Url.encode(cd);
  const out = Core.verifyClientData(b64, {
    challenge: 'abc123',
    type: 'webauthn.create',
    origins: ['http://localhost:3000'],
  });
  assert.equal(out.challenge, 'abc123');
});

test('Core.verifyClientData rejects wrong challenge', () => {
  const cd = makeClientData({
    type: 'webauthn.create',
    challenge: 'wrong',
    origin: 'http://localhost:3000',
  });
  assert.throws(
    () =>
      Core.verifyClientData(Base64Url.encode(cd), {
        challenge: 'right',
        type: 'webauthn.create',
        origins: 'http://localhost:3000',
      }),
    /Challenge mismatch/
  );
});

test('Core.verifyClientData rejects wrong origin', () => {
  const cd = makeClientData({
    type: 'webauthn.create',
    challenge: 'c',
    origin: 'http://evil.com',
  });
  assert.throws(
    () =>
      Core.verifyClientData(Base64Url.encode(cd), {
        challenge: 'c',
        type: 'webauthn.create',
        origins: 'http://localhost:3000',
      }),
    /Origin mismatch/
  );
});

test('Core.verifyClientData rejects wrong type', () => {
  const cd = makeClientData({
    type: 'webauthn.get',
    challenge: 'c',
    origin: 'http://localhost:3000',
  });
  assert.throws(
    () =>
      Core.verifyClientData(Base64Url.encode(cd), {
        challenge: 'c',
        type: 'webauthn.create',
        origins: 'http://localhost:3000',
      }),
    /Wrong clientData type/
  );
});

test('Core.verifyClientData accepts origins array', () => {
  const cd = makeClientData({
    type: 'webauthn.create',
    challenge: 'c',
    origin: 'https://app.com',
  });
  const out = Core.verifyClientData(Base64Url.encode(cd), {
    challenge: 'c',
    type: 'webauthn.create',
    origins: ['http://localhost:3000', 'https://app.com'],
  });
  assert.equal(out.origin, 'https://app.com');
});

// ==================== parseAttestation ====================

test('Core.parseAttestation returns AuthData', () => {
  const { coseBuffer } = makeP256Credential();
  const authData = makeAuthData({
    rpId: 'localhost',
    flags: 0x45,
    signCount: 0,
    credentialId: Buffer.alloc(16, 0xab),
    coseBuffer,
  });

  const attObj = (() => {
    const encodeLength = (major, len) => {
      if (len < 24) return Buffer.from([(major << 5) | len]);
      if (len < 256) return Buffer.from([(major << 5) | 24, len]);
      const b = Buffer.alloc(3);
      b[0] = (major << 5) | 25;
      b.writeUInt16BE(len, 1);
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
  })();

  const { authData: parsed } = Core.parseAttestation(Base64Url.encode(attObj));
  assert.ok(parsed instanceof Core.AuthData);
  assert.deepEqual(parsed.credentialId, Buffer.alloc(16, 0xab));
});
