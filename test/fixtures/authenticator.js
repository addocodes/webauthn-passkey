const crypto = require('crypto');
const { Core } = require('../../src/core/Core');

// ==================== CBOR encoder helper ====================

/**
 * Encode a CBOR map from an array of [key, value] pairs.
 * Keys may be positive or negative integers; values may be integers or Buffers.
 */
function cborEncodeMap(entries) {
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

  const encodeValue = (v) => {
    if (typeof v === 'number') return encodeInt(v);
    if (Buffer.isBuffer(v)) return encodeBytes(v);
    throw new Error('Unsupported fixture value: ' + v);
  };

  const parts = [encodeLength(5, entries.length)];
  for (const [k, v] of entries) {
    parts.push(encodeInt(k), encodeValue(v));
  }
  return Buffer.concat(parts);
}

// ==================== Credential helpers ====================

/**
 * Generate a P-256 key pair and return everything needed to build
 * registration responses in tests.
 *
 * @returns {{
 *   publicKey: crypto.KeyObject,
 *   privateKey: crypto.KeyObject,
 *   coseObj: Record<number, any>,
 *   coseBuffer: Buffer,
 *   spki: Buffer,
 * }}
 */
function makeP256Credential() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
    namedCurve: 'P-256',
  });
  const jwk = publicKey.export({ format: 'jwk' });
  const x = Buffer.from(jwk.x, 'base64url');
  const y = Buffer.from(jwk.y, 'base64url');

  const coseBuffer = cborEncodeMap([
    [1, 2],
    [3, -7],
    [-1, 1],
    [-2, x],
    [-3, y],
  ]);

  return {
    publicKey,
    privateKey,
    coseObj: { 1: 2, 3: -7, [-1]: 1, [-2]: x, [-3]: y },
    coseBuffer,
    spki: publicKey.export({ format: 'der', type: 'spki' }),
  };
}

/**
 * Generate an RSA key pair and return everything needed to build
 * RS256 registration responses in tests.
 *
 * @returns {{
 *   publicKey: crypto.KeyObject,
 *   privateKey: crypto.KeyObject,
 *   coseObj: Record<number, any>,
 *   coseBuffer: Buffer,
 *   spki: Buffer,
 * }}
 */
function makeRSACredential() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const jwk = publicKey.export({ format: 'jwk' });
  const n = Buffer.from(jwk.n, 'base64url');
  const e = Buffer.from(jwk.e, 'base64url');

  const coseBuffer = cborEncodeMap([
    [1, 3],
    [3, -257],
    [-1, n],
    [-2, e],
  ]);

  return {
    publicKey,
    privateKey,
    coseObj: { 1: 3, 3: -257, [-1]: n, [-2]: e },
    coseBuffer,
    spki: publicKey.export({ format: 'der', type: 'spki' }),
  };
}

// ==================== authData helpers ====================

/**
 * Build an authenticatorData buffer (37 bytes + attested credential data).
 */
function makeAuthData({ rpId, flags = 0x45, signCount = 0, credentialId, coseBuffer }) {
  const rpIdHash = Core.sha256(Buffer.from(rpId));

  const head = Buffer.alloc(37);
  rpIdHash.copy(head, 0);
  head[32] = flags;
  head.writeUInt32BE(signCount, 33);

  const aaguid = Buffer.alloc(16);
  const credIdLen = Buffer.alloc(2);
  credIdLen.writeUInt16BE(credentialId.length, 0);

  return Buffer.concat([head, aaguid, credIdLen, credentialId, coseBuffer]);
}

function makeClientData({ type, challenge, origin }) {
  return Buffer.from(JSON.stringify({ type, challenge, origin }));
}

// ==================== attestationObject helper ====================

/**
 * Build a CBOR-encoded attestationObject from an authData buffer.
 */
function buildAttestationObject(authData) {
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

  const t = (s) => {
    const buf = Buffer.from(s);
    return Buffer.concat([encodeLength(3, buf.length), buf]);
  };
  const bb = (buf) => Buffer.concat([encodeLength(2, buf.length), buf]);

  const entries = [
    [t('fmt'), t('none')],
    [t('attStmt'), Buffer.from([0xa0])],
    [t('authData'), bb(authData)],
  ];

  const parts = [encodeLength(5, entries.length)];
  for (const [k, v] of entries) parts.push(k, v);
  return Buffer.concat(parts);
}

// ==================== Response builders ====================

/**
 * Build a full P-256 (ES256) registration response as the browser would return.
 */
function makeRegistrationResponse({ rpId, origin, challenge, credentialId }) {
  const { publicKey, privateKey, coseBuffer } = makeP256Credential();

  const authData = makeAuthData({
    rpId,
    flags: 0x45,
    credentialId,
    coseBuffer,
  });

  const clientDataJSON = makeClientData({
    type: 'webauthn.create',
    challenge,
    origin,
  });

  const attObjBuf = buildAttestationObject(authData);

  return {
    id: Core.base64url.encode(credentialId),
    rawId: Core.base64url.encode(credentialId),
    type: 'public-key',
    response: {
      clientDataJSON: Core.base64url.encode(clientDataJSON),
      attestationObject: Core.base64url.encode(attObjBuf),
    },
    clientExtensionResults: {},
    // Expose internals for tests that need them
    _privateKey: privateKey,
    _publicKey: publicKey,
    _authData: authData,
    _clientDataJSON: clientDataJSON,
    _coseBuffer: coseBuffer,
  };
}

/**
 * Build a full RSA (RS256) registration response.
 */
function makeRSARegistrationResponse({ rpId, origin, challenge, credentialId }) {
  const { publicKey, privateKey, coseBuffer } = makeRSACredential();

  const authData = makeAuthData({
    rpId,
    flags: 0x45,
    credentialId,
    coseBuffer,
  });

  const clientDataJSON = makeClientData({
    type: 'webauthn.create',
    challenge,
    origin,
  });

  const attObjBuf = buildAttestationObject(authData);

  return {
    id: Core.base64url.encode(credentialId),
    rawId: Core.base64url.encode(credentialId),
    type: 'public-key',
    response: {
      clientDataJSON: Core.base64url.encode(clientDataJSON),
      attestationObject: Core.base64url.encode(attObjBuf),
    },
    clientExtensionResults: {},
    _privateKey: privateKey,
    _publicKey: publicKey,
  };
}

/**
 * Build a P-256 (ES256) authentication response as the browser would return.
 */
function makeAuthenticationResponse({
  rpId,
  origin,
  challenge,
  credentialId,
  privateKey,
  counter = 1,
}) {
  const authData = makeAuthData({
    rpId,
    flags: 0x01,
    signCount: counter,
    credentialId: Buffer.alloc(0),
    coseBuffer: Buffer.alloc(0),
  });

  const clientDataJSON = makeClientData({
    type: 'webauthn.get',
    challenge,
    origin,
  });

  const signedData = Buffer.concat([authData, Core.sha256(clientDataJSON)]);
  const signature = crypto.sign('sha256', signedData, {
    key: privateKey,
    dsaEncoding: 'der',
  });

  return {
    id: Core.base64url.encode(credentialId),
    rawId: Core.base64url.encode(credentialId),
    type: 'public-key',
    response: {
      clientDataJSON: Core.base64url.encode(clientDataJSON),
      authenticatorData: Core.base64url.encode(authData),
      signature: Core.base64url.encode(signature),
      userHandle: null,
    },
    clientExtensionResults: {},
  };
}

/**
 * Build an RSA (RS256) authentication response as the browser would return.
 */
function makeRSAAuthenticationResponse({
  rpId,
  origin,
  challenge,
  credentialId,
  privateKey,
  counter = 1,
}) {
  const authData = makeAuthData({
    rpId,
    flags: 0x01,
    signCount: counter,
    credentialId: Buffer.alloc(0),
    coseBuffer: Buffer.alloc(0),
  });

  const clientDataJSON = makeClientData({
    type: 'webauthn.get',
    challenge,
    origin,
  });

  const signedData = Buffer.concat([authData, Core.sha256(clientDataJSON)]);
  const signature = crypto.sign('sha256', signedData, privateKey);

  return {
    id: Core.base64url.encode(credentialId),
    rawId: Core.base64url.encode(credentialId),
    type: 'public-key',
    response: {
      clientDataJSON: Core.base64url.encode(clientDataJSON),
      authenticatorData: Core.base64url.encode(authData),
      signature: Core.base64url.encode(signature),
      userHandle: null,
    },
    clientExtensionResults: {},
  };
}

// ==================== Exports ====================

module.exports = {
  cborEncodeMap,
  makeP256Credential,
  makeRSACredential,
  makeAuthData,
  makeClientData,
  buildAttestationObject,
  makeRegistrationResponse,
  makeRSARegistrationResponse,
  makeAuthenticationResponse,
  makeRSAAuthenticationResponse,
};
