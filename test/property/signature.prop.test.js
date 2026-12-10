const { test } = require('node:test');
const assert = require('node:assert/strict');
const fc = require('fast-check');
const crypto = require('crypto');
const { Core } = require('../../src/core/Core');

test('ES256 signatures verify for arbitrary data', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = publicKey.export({ format: 'der', type: 'spki' });

  fc.assert(
    fc.property(fc.uint8Array({ minLength: 1, maxLength: 1024 }), (bytes) => {
      const data = Buffer.from(bytes);
      const sig = crypto.sign('sha256', data, { key: privateKey, dsaEncoding: 'der' });
      return Core.verifySignature(spki, sig, data) === true;
    }),
    { numRuns: 100 }
  );
});

test('tampered data invalidates signature', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = publicKey.export({ format: 'der', type: 'spki' });

  fc.assert(
    fc.property(
      fc.uint8Array({ minLength: 1, maxLength: 100 }),
      fc.uint8Array({ minLength: 1, maxLength: 100 }),
      (a, b) => {
        const sig = crypto.sign('sha256', Buffer.from(a), { key: privateKey, dsaEncoding: 'der' });
        const tamperedData = Buffer.from(b);
        if (Buffer.compare(Buffer.from(a), tamperedData) === 0) return true;
        return Core.verifySignature(spki, sig, tamperedData) === false;
      }
    ),
    { numRuns: 100 }
  );
});
