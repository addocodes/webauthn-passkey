const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Cbor } = require('../../src/core/Cbor');
const { cborEncodeMap } = require('../fixtures/authenticator');

test('Cbor decodes small unsigned ints', () => {
  assert.equal(Cbor.decode(Buffer.from([0x00])), 0);
  assert.equal(Cbor.decode(Buffer.from([0x17])), 23);
});

test('Cbor decodes 24-bit uint', () => {
  assert.equal(Cbor.decode(Buffer.from([0x18, 0x64])), 100);
});

test('Cbor decodes 16-bit uint', () => {
  assert.equal(Cbor.decode(Buffer.from([0x19, 0x01, 0x00])), 256);
});

test('Cbor decodes 32-bit uint', () => {
  const buf = Buffer.alloc(5);
  buf[0] = 0x1a;
  buf.writeUInt32BE(0x10000, 1);
  assert.equal(Cbor.decode(buf), 0x10000);
});

test('Cbor decodes negative ints', () => {
  assert.equal(Cbor.decode(Buffer.from([0x20])), -1);
  assert.equal(Cbor.decode(Buffer.from([0x37])), -24);
});

test('Cbor decodes byte strings', () => {
  const buf = Buffer.from([0x45, 0x68, 0x65, 0x6c, 0x6c, 0x6f]);
  assert.equal(Cbor.decode(buf).toString(), 'hello');
});

test('Cbor decodes text strings', () => {
  const buf = Buffer.from([0x65, 0x68, 0x65, 0x6c, 0x6c, 0x6f]);
  assert.equal(Cbor.decode(buf), 'hello');
});

test('Cbor decodes arrays', () => {
  // [1, 2, 3]
  const buf = Buffer.from([0x83, 0x01, 0x02, 0x03]);
  assert.deepEqual(Cbor.decode(buf), [1, 2, 3]);
});

test('Cbor decodes maps', () => {
  // {"a": 1}
  const buf = Buffer.from([0xa1, 0x61, 0x61, 0x01]);
  assert.deepEqual(Cbor.decode(buf), { a: 1 });
});

test('Cbor decodes booleans and null', () => {
  assert.equal(Cbor.decode(Buffer.from([0xf4])), false);
  assert.equal(Cbor.decode(Buffer.from([0xf5])), true);
  assert.equal(Cbor.decode(Buffer.from([0xf6])), null);
});

test('Cbor round-trips a registration attestationObject-like map', () => {
  const encoded = cborEncodeMap([
    [1, 2],
    [3, -7],
    [-1, 1],
  ]);
  const decoded = Cbor.decode(encoded);
  assert.equal(decoded[1], 2);
  assert.equal(decoded[3], -7);
  assert.equal(decoded[-1], 1);
});

test('Cbor rejects unsupported length', () => {
  const buf = Buffer.from([0x1f]); // additional info 31 (indefinite) unsupported
  assert.throws(() => Cbor.decode(buf), /Unsupported CBOR length/);
});

test('Cbor rejects unsupported simple value', () => {
  const buf = Buffer.from([0xf7]); // undefined
  assert.throws(() => Cbor.decode(buf), /Unsupported CBOR simple value/);
});
