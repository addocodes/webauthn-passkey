const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { Cose } = require('../../src/core/Cose');
const {
  makeP256Credential,
  makeP384Credential,
  makeRSACredential,
  makeEdDSACredential,
} = require('../fixtures/authenticator');

// ==================== ES256 ====================

test('Cose.ecPointToSpki produces a valid P-256 SPKI DER', () => {
  const point = Buffer.concat([
    Buffer.from([0x04]),
    crypto.randomBytes(32),
    crypto.randomBytes(32),
  ]);
  const spki = Cose.ecPointToSpki(point);
  assert.equal(spki[0], 0x30);
  assert.equal(spki.length, 91);
});

test('Cose.toPublicKey converts real P-256 COSE → KeyObject', () => {
  const { coseObj, spki } = makeP256Credential();
  const key = Cose.toPublicKey(coseObj);
  const exported = key.export({ format: 'der', type: 'spki' });
  assert.deepEqual(exported, spki);
  assert.equal(key.asymmetricKeyType, 'ec');
});

// ==================== ES384 ====================

test('Cose.ecPointToSpki produces a valid P-384 SPKI DER', () => {
  const point = Buffer.concat([
    Buffer.from([0x04]),
    crypto.randomBytes(48),
    crypto.randomBytes(48),
  ]);
  const spki = Cose.ecPointToSpki(point, 'P-384');
  assert.equal(spki[0], 0x30);
  assert.equal(spki.length, 120);
});

test('Cose.toPublicKey converts ES384 COSE → KeyObject', () => {
  const { coseObj, spki } = makeP384Credential();
  const key = Cose.toPublicKey(coseObj);
  assert.equal(key.asymmetricKeyType, 'ec');
  assert.equal(key.asymmetricKeyDetails.namedCurve, 'secp384r1');
  assert.deepEqual(
    key.export({ format: 'der', type: 'spki' }),
    spki
  );
});

// ==================== RS256 ====================

test('Cose.toPublicKey converts RSA COSE → KeyObject', () => {
  const { coseObj, spki } = makeRSACredential();
  const key = Cose.toPublicKey(coseObj);
  assert.equal(key.asymmetricKeyType, 'rsa');
  assert.deepEqual(
    key.export({ format: 'der', type: 'spki' }),
    spki
  );
});

test('Cose.toPublicKey handles RSA modulus with leading zeros', () => {
  const { coseObj } = makeRSACredential();
  const n = coseObj[-1];
  const nPadded = Buffer.concat([Buffer.from([0x00, 0x00]), n]);

  const padded = { 1: 3, 3: -257, [-1]: nPadded, [-2]: coseObj[-2] };
  const key = Cose.toPublicKey(padded);
  assert.equal(key.asymmetricKeyType, 'rsa');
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

// ==================== EdDSA ====================

test('Cose.toPublicKey converts EdDSA COSE → KeyObject', () => {
  const { coseObj, spki } = makeEdDSACredential();
  const key = Cose.toPublicKey(coseObj);
  assert.equal(key.asymmetricKeyType, 'ed25519');
  assert.deepEqual(
    key.export({ format: 'der', type: 'spki' }),
    spki
  );
});

test('Cose.toPublicKey rejects non-Ed25519 OKP curves', () => {
  assert.throws(
    () => Cose.toPublicKey({ 1: 1, 3: -8, [-1]: 7, [-2]: Buffer.alloc(32) }),
    /Only Ed25519 \(crv=6\) supported/
  );
});

test('Cose.toPublicKey rejects malformed Ed25519 (wrong x length)', () => {
  assert.throws(
    () => Cose.toPublicKey({ 1: 1, 3: -8, [-1]: 6, [-2]: Buffer.alloc(16) }),
    /Malformed Ed25519 COSE key/
  );
});

// ==================== Unsupported ====================

test('Cose.toPublicKey rejects unsupported kty', () => {
  assert.throws(() => Cose.toPublicKey({ 1: 99 }), /Unsupported COSE kty: 99/);
});

test('Cose.toPublicKey rejects non-P-256/P-384 EC curves', () => {
  assert.throws(
    () =>
      Cose.toPublicKey({
        1: 2,
        [-1]: 3,
        [-2]: Buffer.alloc(32),
        [-3]: Buffer.alloc(32),
      }),
    /Only P-256 \(crv=1\) and P-384 \(crv=2\) supported/
  );
});

// ==================== algorithmFromKey ====================

test('Cose.algorithmFromKey identifies ES256', () => {
  const { coseObj } = makeP256Credential();
  const alg = Cose.algorithmFromKey(coseObj);
  assert.equal(alg.name, 'ES256');
  assert.equal(alg.alg, -7);
  assert.equal(alg.hash, 'sha256');
  assert.equal(alg.type, 'ec');
});

test('Cose.algorithmFromKey identifies ES384', () => {
  const { coseObj } = makeP384Credential();
  const alg = Cose.algorithmFromKey(coseObj);
  assert.equal(alg.name, 'ES384');
  assert.equal(alg.alg, -35);
  assert.equal(alg.hash, 'sha384');
  assert.equal(alg.type, 'ec');
});

test('Cose.algorithmFromKey identifies RS256', () => {
  const { coseObj } = makeRSACredential();
  const alg = Cose.algorithmFromKey(coseObj);
  assert.equal(alg.name, 'RS256');
  assert.equal(alg.alg, -257);
  assert.equal(alg.hash, 'sha256');
  assert.equal(alg.type, 'rsa');
});

test('Cose.algorithmFromKey identifies EdDSA', () => {
  const { coseObj } = makeEdDSACredential();
  const alg = Cose.algorithmFromKey(coseObj);
  assert.equal(alg.name, 'EdDSA');
  assert.equal(alg.alg, -8);
  assert.equal(alg.hash, null);
  assert.equal(alg.type, 'ed25519');
});

test('Cose.algorithmFromKey throws for unsupported curve', () => {
  assert.throws(
    () => Cose.algorithmFromKey({ 1: 2, [-1]: 3 }),
    /Unsupported EC curve/
  );
});

test('Cose.algorithmFromKey throws for unsupported kty', () => {
  assert.throws(
    () => Cose.algorithmFromKey({ 1: 99 }),
    /Unsupported COSE kty/
  );
});
