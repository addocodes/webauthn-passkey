const { test } = require('node:test');
const assert = require('node:assert/strict');
const { WebAuthnError } = require('../../src/errors/WebAuthnError');

test('WebAuthnError carries code and statusCode', () => {
  const e = new WebAuthnError('X', 'msg', 418);
  assert.equal(e.code, 'X');
  assert.equal(e.statusCode, 418);
  assert.equal(e.message, 'msg');
  assert.equal(e.name, 'WebAuthnError');
});

test('WebAuthnError defaults statusCode to 400', () => {
  assert.equal(new WebAuthnError('X', 'm').statusCode, 400);
});

test('factory methods set correct codes', () => {
  assert.equal(WebAuthnError.challengeMismatch().code, 'CHALLENGE_MISMATCH');
  assert.equal(WebAuthnError.originMismatch().code, 'ORIGIN_MISMATCH');
  assert.equal(WebAuthnError.rpIdMismatch().code, 'RPID_MISMATCH');
  assert.equal(WebAuthnError.invalidSignature().code, 'INVALID_SIGNATURE');
  assert.equal(WebAuthnError.unknownCredential().code, 'UNKNOWN_CREDENTIAL');
  assert.equal(WebAuthnError.userNotFound().code, 'USER_NOT_FOUND');
  assert.equal(WebAuthnError.userNotFound().statusCode, 404);
  assert.equal(WebAuthnError.challengeExpired().code, 'CHALLENGE_EXPIRED');
  assert.equal(WebAuthnError.counterRegression().code, 'COUNTER_REGRESSION');
  assert.equal(WebAuthnError.malformed().code, 'MALFORMED');
  assert.equal(WebAuthnError.malformed('custom').message, 'custom');
});

test('is instanceof Error', () => {
  assert.ok(WebAuthnError.malformed() instanceof Error);
});
