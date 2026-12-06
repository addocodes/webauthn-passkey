/**
 * Static base64url / hex vectors used across tests.
 * Generated offline; do NOT regenerate inside tests (keeps CI deterministic).
 */
module.exports = {
  // base64url known-answer
  base64url: {
    input: Buffer.from('hello world'),
    encoded: 'aGVsbG8gd29ybGQ',
    padded: 'aGVsbG8gd29ybGQ=',
    urlSafe: Buffer.from([0xfb, 0xff, 0xbf]),
    urlSafeEncoded: '-_-_',
  },

  // CBOR: {"a": 1, "b": [2, 3]} encoded
  cborSimple: {
    hex: 'a26161016162820203',
    value: { a: 1, b: [2, 3] },
  },

  // CBOR: byte string "hello"
  cborBytes: {
    hex: '4568656c6c6f',
    value: Buffer.from('hello'),
  },

  // CBOR: text string "hello"
  cborText: {
    hex: '6568656c6c6f',
    value: 'hello',
  },

  // CBOR: negative int -1, -24, -25
  cborNegative: {
    hex: '20373818', // -1, -24, -25 (last wraps) — this is illustrative
    note: 'Do not use for strict assertions; covers int boundaries.',
  },

  // P-256 sample COSE public key (from spec / virtual authenticator)
  // COSE key: {1:2, 3:-7, -1:1, -2:<32 bytes>, -3:<32 bytes>}
  coseP256: {
    // A real, valid P-256 COSE key encoded as CBOR (map with 5 entries)
    // Synthesized via crypto.generateKeyPairSync('ec',{namedCurve:'P-256'}) at fixture build time
    // Actual value provided in helpers/buildCoseP256.js
    note: 'Built dynamically in fixtures/authenticator.js',
  },
};
