const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const {
  WebAuthn,
  MemoryStorage,
  AttestationVerifier,
  TrustStore,
  Core,
} = require('../../src/index');

// ==================== CBOR encoder ====================

function cborEncode(value) {
  const encodeLength = (major, len) => {
    if (len < 24) return Buffer.from([(major << 5) | len]);
    if (len < 256) return Buffer.from([(major << 5) | 24, len]);
    if (len < 65536) {
      const b = Buffer.alloc(3);
      b[0] = (major << 5) | 25;
      b.writeUInt16BE(len, 1);
      return b;
    }
    const b = Buffer.alloc(5);
    b[0] = (major << 5) | 26;
    b.writeUInt32BE(len, 1);
    return b;
  };

  const encodeInt = (n) => {
    if (n >= 0) return encodeLength(0, n);
    return encodeLength(1, -1 - n);
  };

  const encodeBytes = (buf) =>
    Buffer.concat([encodeLength(2, buf.length), buf]);

  const encodeText = (str) => {
    const buf = Buffer.from(str, 'utf8');
    return Buffer.concat([encodeLength(3, buf.length), buf]);
  };

  if (typeof value === 'number') return encodeInt(value);
  if (typeof value === 'boolean') return Buffer.from([value ? 0xf5 : 0xf4]);
  if (value === null) return Buffer.from([0xf6]);
  if (Buffer.isBuffer(value)) return encodeBytes(value);
  if (typeof value === 'string') return encodeText(value);
  if (Array.isArray(value)) {
    const head = encodeLength(4, value.length);
    return Buffer.concat([head, ...value.map(cborEncode)]);
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    const head = encodeLength(5, keys.length);
    const parts = [head];
    for (const k of keys) {
      const keyPart = /^-?\d+$/.test(k) ? encodeInt(Number(k)) : encodeText(k);
      parts.push(keyPart, cborEncode(value[k]));
    }
    return Buffer.concat(parts);
  }

  throw new Error('Unsupported CBOR value: ' + typeof value);
}

// ==================== Fixture builder ====================

function buildSelfAttestedRegistration({ rpId, origin, challenge, credentialId }) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  const x = Buffer.from(jwk.x, 'base64url');
  const y = Buffer.from(jwk.y, 'base64url');

  const coseBuffer = cborEncode({
    1: 2,
    3: -7,
    '-1': 1,
    '-2': x,
    '-3': y,
  });

  const rpIdHash = crypto.createHash('sha256').update(rpId).digest();
  const head = Buffer.alloc(37);
  rpIdHash.copy(head, 0);
  head[32] = 0x45;
  head.writeUInt32BE(0, 33);

  const aaguid = Buffer.alloc(16);
  const credIdLen = Buffer.alloc(2);
  credIdLen.writeUInt16BE(credentialId.length, 0);

  const authData = Buffer.concat([head, aaguid, credIdLen, credentialId, coseBuffer]);

  const clientDataJSON = Buffer.from(JSON.stringify({
    type: 'webauthn.create',
    challenge,
    origin,
  }));
  const clientDataHash = crypto.createHash('sha256').update(clientDataJSON).digest();

  const signedData = Buffer.concat([authData, clientDataHash]);
  const sig = crypto.sign('sha256', signedData, { key: privateKey, dsaEncoding: 'der' });

  const attObjBuf = cborEncode({
    fmt: 'packed',
    attStmt: {
      3: -7,
      sig: sig,
    },
    authData: authData,
  });

  return {
    id: Core.base64url.encode(credentialId),
    rawId: Core.base64url.encode(credentialId),
    type: 'public-key',
    response: {
      clientDataJSON: clientDataJSON.toString('base64url'),
      attestationObject: attObjBuf.toString('base64url'),
    },
    clientExtensionResults: {},
  };
}

// ==================== Tests ====================

test('registration succeeds in attestation mode "none"', async () => {
  const wa = new WebAuthn({
    rpName: 'Liora Addo',
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    storage: new MemoryStorage(),
    attestation: 'none',
  });

  const opts = await wa.generateRegistrationOptions({ username: 'liora' });
  const response = buildSelfAttestedRegistration({
    rpId: 'localhost',
    origin: 'http://localhost:3000',
    challenge: opts.publicKey.challenge,
    credentialId: crypto.randomBytes(16),
  });

  const result = await wa.verifyRegistration({
    challengeKey: opts.challengeKey,
    response,
    username: 'liora',
  });

  assert.equal(result.verified, true);
  assert.equal(result.username, 'liora');
});

test('AttestationVerifier rejects tampered signature', async () => {
  const verifier = new AttestationVerifier({
    mode: 'direct',
    trustStore: new TrustStore({ mode: 'none' }),
  });

  const credentialId = crypto.randomBytes(16);
  const { publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  const x = Buffer.from(jwk.x, 'base64url');
  const y = Buffer.from(jwk.y, 'base64url');

  const coseBuffer = cborEncode({
    1: 2,
    3: -7,
    '-1': 1,
    '-2': x,
    '-3': y,
  });

  const rpIdHash = crypto.createHash('sha256').update('localhost').digest();
  const head = Buffer.alloc(37);
  rpIdHash.copy(head, 0);
  head[32] = 0x45;
  head.writeUInt32BE(0, 33);
  const aaguid = Buffer.alloc(16);
  const credIdLen = Buffer.alloc(2);
  credIdLen.writeUInt16BE(credentialId.length, 0);
  const authData = Buffer.concat([head, aaguid, credIdLen, credentialId, coseBuffer]);

  const attObj = {
    fmt: 'packed',
    attStmt: {
      3: -7,
      sig: Buffer.from([0x00, 0x01, 0x02, 0x03]),
    },
    authData: authData,
  };

  await assert.rejects(
    () => verifier.verify({
      attObj,
      authDataRaw: authData,
      clientDataHash: crypto.randomBytes(32),
      aaguid: '00000000000000000000000000000000',
    }),
    /attestation|signature/i
  );
});

test('AttestationVerifier rejects AAGUID not in allowlist', async () => {
  const verifier = new AttestationVerifier({
    mode: 'direct',
    allowedAaguids: ['allowed-aaguid'],
  });

  await assert.rejects(
    () => verifier.verify({
      attObj: { fmt: 'none', attStmt: {}, authData: Buffer.alloc(37) },
      authDataRaw: Buffer.alloc(37),
      clientDataHash: crypto.randomBytes(32),
      aaguid: 'not-allowed-aaguid',
    }),
    /AAGUID.*not allowed/i
  );
});
