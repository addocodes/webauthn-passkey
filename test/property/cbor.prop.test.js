const { test } = require('node:test');
const assert = require('node:assert/strict');
const fc = require('fast-check');
const { Cbor } = require('../../src/core/Cbor');

/**
 * Encode a value as CBOR (subset — ints, strings, arrays, maps).
 */
function encodeCbor(value) {
  const parts = [];
  const enc = (v) => {
    if (typeof v === 'number' && v >= 0 && v < 24) {
      parts.push(Buffer.from([v]));
    } else if (typeof v === 'number' && v >= 0 && v < 256) {
      parts.push(Buffer.from([0x18, v]));
    } else if (typeof v === 'number' && v >= 0 && v < 65536) {
      const b = Buffer.alloc(3);
      b[0] = 0x19;
      b.writeUInt16BE(v, 1);
      parts.push(b);
    } else if (typeof v === 'string') {
      const buf = Buffer.from(v);
      const head = buf.length < 24
        ? Buffer.from([0x60 | buf.length])
        : Buffer.from([0x78, buf.length]);
      parts.push(head, buf);
    } else if (Array.isArray(v)) {
      parts.push(Buffer.from([0x80 | v.length]));
      v.forEach(enc);
    } else if (v && typeof v === 'object') {
      const keys = Object.keys(v);
      parts.push(Buffer.from([0xa0 | keys.length]));
      keys.forEach((k) => {
        enc(k);
        enc(v[k]);
      });
    }
  };
  enc(value);
  return Buffer.concat(parts);
}

test('CBOR round-trips simple values', () => {
  fc.assert(
    fc.property(
      fc.oneof(
        fc.integer({ min: 0, max: 65535 }),
        fc.string({ maxLength: 100 })
      ),
      (value) => {
        const buf = encodeCbor(value);
        return Cbor.decode(buf) === value;
      }
    ),
    { numRuns: 200 }
  );
});

test('CBOR never crashes on random bytes', () => {
  fc.assert(
    fc.property(fc.uint8Array({ maxLength: 256 }), (bytes) => {
      try {
        Cbor.decode(Buffer.from(bytes));
      } catch {
        // Expected — most random bytes aren't valid CBOR
      }
      return true;
    }),
    { numRuns: 500 }
  );
});
