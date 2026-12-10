const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { Core } = require('../../src/core/Core');

const VECTORS_DIR = path.join(__dirname, 'vectors');

/**
 * W3C conformance vectors — download from
 * https://github.com/w3c/webauthn/tree/main/verification-test-vectors
 *
 * Drop the JSON files into test/conformance/vectors/.
 * Each file contains:
 *   {
 *     name: "human-readable name",
 *     clientDataJSON: <base64url>,
 *     authenticatorData: <base64url>,
 *     signature: <base64url>,
 *     publicKey: <PEM or JWK>,
 *     expected: "valid" | "invalid",
 *     reason: "why it should pass or fail"
 *   }
 */
function loadVectors() {
  if (!fs.existsSync(VECTORS_DIR)) return [];
  return fs
    .readdirSync(VECTORS_DIR)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => {
      const data = JSON.parse(fs.readFileSync(path.join(VECTORS_DIR, f), 'utf8'));
      return Array.isArray(data) ? data : [data];
    });
}

const vectors = loadVectors();

if (vectors.length === 0) {
  test('W3C conformance — skipped (no vectors)', () => {
    console.log('Add W3C test vectors to test/conformance/vectors/ to run this suite.');
  });
} else {
  for (const vector of vectors) {
    test(`W3C conformance: ${vector.name}`, () => {
      const clientDataJSON = Core.base64url.decode(vector.clientDataJSON);
      const authData = Core.base64url.decode(vector.authenticatorData);
      const signature = Core.base64url.decode(vector.signature);
      const publicKey = vector.publicKey;

      const spki = typeof publicKey === 'string'
        ? Buffer.from(publicKey.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64')
        : null;

      if (!spki) {
        // JWK format
        const keyObj = require('crypto').createPublicKey({ key: publicKey, format: 'jwk' });
        const spkiBuf = keyObj.export({ format: 'der', type: 'spki' });
        const clientDataHash = Core.sha256(clientDataJSON);
        const signedData = Buffer.concat([authData, clientDataHash]);
        const ok = Core.verifySignature(spkiBuf, signature, signedData);
        assert.equal(ok, vector.expected === 'valid', vector.reason);
        return;
      }

      const clientDataHash = Core.sha256(clientDataJSON);
      const signedData = Buffer.concat([authData, clientDataHash]);
      const ok = Core.verifySignature(spki, signature, signedData);
      assert.equal(ok, vector.expected === 'valid', vector.reason);
    });
  }
}
