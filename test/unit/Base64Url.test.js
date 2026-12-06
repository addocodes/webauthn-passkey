const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Base64Url } = require('../../src/core/Base64Url');

test('Base64Url.encode strips padding', () => {
  assert.equal(Base64Url.encode(Buffer.from('hello world')), 'aGVsbG8gd29ybGQ');
});

test('Base64Url.encode produces URL-safe chars', () => {
  const buf = Buffer.from([0xfb, 0xff, 0xbf]);
  const enc = Base64Url.encode(buf);
  assert.equal(enc, '-_-_');
  assert.ok(!enc.includes('+'));
  assert.ok(!enc.includes('/'));
  assert.ok(!enc.includes('='));
});

test('Base64Url.decode handles standard and URL-safe input', () => {
  const buf = Base64Url.decode('aGVsbG8gd29ybGQ');
  assert.equal(buf.toString(), 'hello world');

  const buf2 = Base64Url.decode('-_-_');
  assert.deepEqual([...buf2], [0xfb, 0xff, 0xbf]);
});

test('Base64Url round-trips arbitrary bytes', () => {
  for (let i = 0; i < 100; i++) {
    const buf = require('crypto').randomBytes(64);
    assert.deepEqual(Base64Url.decode(Base64Url.encode(buf)), buf);
  }
});

test('Base64Url.decode tolerates missing padding', () => {
  assert.equal(Base64Url.decode('aGVsbG8').toString(), 'hello');
});
