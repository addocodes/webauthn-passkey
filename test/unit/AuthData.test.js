const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { AuthData } = require('../../src/core/AuthData');
const { makeAuthData, makeP256Credential } = require('../fixtures/authenticator');

test('AuthData parses rpIdHash, flags, signCount', () => {
  const authData = makeAuthData({
    rpId: 'localhost',
    flags: 0x01,
    signCount: 42,
    credentialId: Buffer.alloc(0),
    coseBuffer: Buffer.alloc(0),
  });
  const parsed = new AuthData(authData);
  assert.equal(parsed.signCount, 42);
  assert.equal(parsed.userPresent, true);
  assert.equal(parsed.userVerified, false);
  assert.equal(parsed.hasAttestedData, false);
});

test('AuthData parses attested credential data', () => {
  const { coseBuffer } = makeP256Credential();
  const credId = crypto.randomBytes(16);
  const authData = makeAuthData({
    rpId: 'localhost',
    flags: 0x45,
    signCount: 0,
    credentialId: credId,
    coseBuffer,
  });
  const parsed = new AuthData(authData);
  assert.equal(parsed.hasAttestedData, true);
  assert.deepEqual(parsed.credentialId, credId);
  assert.ok(parsed.credentialPublicKey);
});

test('AuthData.verifyRpId matches', () => {
  const authData = makeAuthData({
    rpId: 'example.com',
    flags: 0x01,
    signCount: 0,
    credentialId: Buffer.alloc(0),
    coseBuffer: Buffer.alloc(0),
  });
  assert.equal(new AuthData(authData).verifyRpId('example.com'), true);
  assert.equal(new AuthData(authData).verifyRpId('other.com'), false);
});
