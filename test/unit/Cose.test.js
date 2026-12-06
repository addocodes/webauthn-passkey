const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { Cose } = require('../../src/core/Cose');
const { makeP256Credential } = require('../fixtures/authenticator');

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
});

test('Cose.toPublicKey rejects unsupported kty', () => {
  assert.throws(() => Cose.toPublicKey({ 1: 3 }), /RSA \(kty=3\) not yet supported/);
  assert.throws(() => Cose.toPublicKey({ 1: 99 }), /Unsupported COSE kty: 99/);
});

test('Cose.toPublicKey rejects non-P-256 curves', () => {
  assert.throws(
    () => Cose.toPublicKey({ 1: 2, [-1]: 2, [-2]: Buffer.alloc(32), [-3]: Buffer.alloc(32) }),
    /Only P-256 \(crv=1\) supported/
  );
});
