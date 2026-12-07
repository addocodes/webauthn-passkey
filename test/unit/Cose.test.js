const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { Cose } = require('../../src/core/Cose');
const { makeP256Credential } = require('../fixtures/authenticator');

// ==================== EC2 (P-256) ====================

test('Cose.ecPointToSpki produces a valid SPKI DER', () => {
  const point = Buffer.concat([
    Buffer.from([0x04]),
    crypto.randomBytes(32),
    crypto.randomBytes(32),
  ]);
  const spki = Cose.ecPointToSpki(point);
  assert.equal(spki[0], 0x30); // SEQUENCE
  assert.equal(spki.length, 91); // prefix(26) + point(65)
});

test('Cose.toPublicKey converts real P-256 COSE → KeyObject', () => {
  const { coseObj, spki } = makeP256Credential();
  const key = Cose.toPublicKey(coseObj);
  const exported = key.export({ format: 'der', type: 'spki' });
  assert.deepEqual(exported, spki);
  assert.equal(key.asymmetricKeyType, 'ec');
});

test('Cose.toPublicKey rejects unsupported kty', () => {
  assert.throws(() => Cose.toPublicKey({ 1: 99 }), /Unsupported COSE kty: 99/);
});

test('Cose.toPublicKey rejects non-P-256 curves', () => {
  assert.throws(
    () =>
      Cose.toPublicKey({
        1: 2,
        [-1]: 2,
        [-2]: Buffer.alloc(32),
        [-3]: Buffer.alloc(32),
      }),
    /Only P-256 \(crv=1\) supported/
  );
});

// ==================== RSA (RS256) ====================

test('Cose.toPublicKey converts RSA COSE → KeyObject', () => {
  const { publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = publicKey.export({ format: 'jwk' });
  const n = Buffer.from(jwk.n, 'base64url');
  const e = Buffer.from(jwk.e, 'base64url');

  const coseKey = { 1: 3, 3: -257, [-1]: n, [-2]: e };
  const key = Cose.toPublicKey(coseKey);

  assert.equal(key.asymmetricKeyType, 'rsa');
  assert.deepEqual(
    key.export({ format: 'der', type: 'spki' }),
    publicKey.export({ format: 'der', type: 'spki' })
  );
});

test('Cose.toPublicKey handles RSA modulus with leading zeros', () => {
  const { publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = publicKey.export({ format: 'jwk' });
  const n = Buffer.from(jwk.n, 'base64url');
  const e = Buffer.from(jwk.e, 'base64url');

  const nPadded = Buffer.concat([Buffer.from([0x00, 0x00]), n]);
  const coseKey = { 1: 3, 3: -257, [-1]: nPadded, [-2]: e };
  const key = Cose.toPublicKey(coseKey);

  assert.deepEqual(
    key.export({ format: 'der', type: 'spki' }),
    publicKey.export({ format: 'der', type: 'spki' })
  );
});

test('Cose.toPublicKey rejects malformed RSA (missing modulus)', () => {
  assert.throws(
    () => Cose.toPublicKey({ 1: 3, 3: -257, [-2]: Buffer.from([1, 0, 1]) }),
    /Malformed RSA COSE key/
  );
});

test('Cose.toPublicKey rejects malformed RSA (missing exponent)', () => {
  assert.throws(
    () => Cose.toPublicKey({ 1: 3, 3: -257, [-1]: Buffer.alloc(256) }),
    /Malformed RSA COSE key/
  );
});

test('Cose.toPublicKey rejects RSA with empty modulus', () => {
  assert.throws(
    () => Cose.toPublicKey({ 1: 3, 3: -257, [-1]: Buffer.alloc(0), [-2]: Buffer.from([1, 0, 1]) }),
    /Malformed RSA COSE key/
  );
});
