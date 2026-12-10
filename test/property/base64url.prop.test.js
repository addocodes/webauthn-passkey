const { test } = require('node:test');
const assert = require('node:assert/strict');
const fc = require('fast-check');
const { Core } = require('../../src/core/Core');

test('base64url round-trips arbitrary bytes', () => {
  fc.assert(
    fc.property(fc.uint8Array({ maxLength: 1024 }), (bytes) => {
      const encoded = Core.base64url.encode(Buffer.from(bytes));
      const decoded = Core.base64url.decode(encoded);
      return Buffer.compare(decoded, Buffer.from(bytes)) === 0;
    }),
    { numRuns: 500 }
  );
});

test('base64url never produces +, /, or =', () => {
  fc.assert(
    fc.property(fc.uint8Array({ maxLength: 256 }), (bytes) => {
      const encoded = Core.base64url.encode(Buffer.from(bytes));
      return !/[+/=]/.test(encoded);
    }),
    { numRuns: 500 }
  );
});
