const crypto = require('crypto');
const { Core } = require('../../src/core/Core');

/**
 * Build a COSE_Key CBOR map that mirrors what an authenticator would emit.
 * We assemble it manually (a tiny CBOR encoder) so we control every byte.
 */
function cborEncodeMap(entries) {
  // entries: [[key, value]] where value is number | Buffer | object (map)
  // Simplified encoder: only handles the structures we need.
  const parts = [];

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

  const encodeBytes = (buf) => Buffer.concat([encodeLength(2, buf.length), buf]);
  const encodeText = (s) => encodeBytes(Buffer.from(s)); // for tests we use bytes only

  const encodeValue = (v) => {
    if (typeof v === 'number') return encodeInt(v);
    if (Buffer.isBuffer(v)) return encodeBytes(v);
    if (v && typeof v === 'object') {
      const keys = Object.keys(v).map(Number);
      const head = encodeLength(5, keys.length);
      const body = [];
      for (const k of keys) {
        body.push(encodeInt(k), encodeValue(v[k]));
      }
      return Buffer.concat([head, ...body]);
    }
    throw new Error('Unsupported fixture value: ' + v);
  };

  parts.push(encodeLength(5, entries.length));
  for (const [k, v] of entries) {
    parts.push(encodeInt(k), encodeValue(v));
  }
  return Buffer.concat(parts);
}

/**
 * Generate a P-256 key pair + COSE key + SPKI DER.
 */
function makeP256Credential() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  const x = Buffer.from(jwk.x, 'base64url');
  const y = Buffer.from(jwk.y, 'base64url');

  const coseObj = { 1: 2, 3: -7, '-1': 1, '-2': x, '-3': y };
  // our COSE reader uses numeric keys via object indexing — build numeric map directly
  const coseNumeric = { 1: 2, 3: -7, [-1]: 1, [-2]: x, [-3]: y };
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
    coseBuffer,
    coseObj: coseNumeric,
    spki: publicKey.export({ format: 'der', type: 'spki' }),
  };
}

/**
 * Build an authenticatorData buffer (37 + attested cred data).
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

/**
 * Build a clientDataJSON blob.
 */
function makeClientData({ type, challenge, origin }) {
  return Buffer.from(JSON.stringify({ type, challenge, origin }));
}

/**
 * Sign authData || sha256(clientDataJSON) with P-256 (DER signature).
 */
function sign(privKey, authData, clientDataJSON) {
  const clientDataHash = Core.sha256(clientDataJSON);
  const signedData = Buffer.concat([authData, clientDataHash]);
  return crypto.sign('sha256', signedData, { key: privKey, dsaEncoding: 'der' });
}

/**
 * End-to-end fixture: produce the exact JSON an authenticator returns for registration.
 */
function makeRegistrationResponse({ rpId, origin, challenge, credentialId }) {
  const { publicKey, privateKey, coseBuffer } = makeP256Credential();
  const authData = makeAuthData({ rpId, flags: 0x45, credentialId, coseBuffer });
  const clientDataJSON = makeClientData({ type: 'webauthn.create', challenge, origin });

  // attestationObject = CBOR{fmt:"none", attStmt:{}, authData}
  const attObj = cborEncodeMap([
    [Buffer.from('fmt'), Buffer.from('none')],
    // Note: keys in real attestationObject are text strings, but CBOR bytes are fine for
    // Core.parseAttestation — we just need attObj.authData to survive CBOR round-trip.
  ]);

  // Simpler: hand-build attestationObject CBOR with proper structure
  // {"fmt":"none","attStmt":{},"authData":<bytes>}
  const attObjBuf = (() => {
    const encodeLength = (major, len) => {
      if (len < 24) return Buffer.from([(major << 5) | len]);
      if (len < 256) return Buffer.from([(major << 5) | 24, len]);
      if (len < 65536) { const b = Buffer.alloc(3); b[0] = (major << 5) | 25; b.writeUInt16BE(len, 1); return b; }
      const b = Buffer.alloc(5); b[0] = (major << 5) | 26; b.writeUInt32BE(len, 1); return b;
    };
    const t = (s) => { const buf = Buffer.from(s); return Buffer.concat([encodeLength(3, buf.length), buf]); };
    const b = (buf) => Buffer.concat([encodeLength(2, buf.length), buf]);
    const m = (entries) => {
      const parts = [encodeLength(5, entries.length)];
      for (const [k, v] of entries) parts.push(k, v);
      return Buffer.concat(parts);
    };

    return m([
      [t('fmt'), t('none')],
      [t('attStmt'), m([])],
      [t('authData'), b(authData)],
    ]);
  })();

  return {
    id: Core.base64url.encode(credentialId),
    rawId: Core.base64url.encode(credentialId),
    type: 'public-key',
    response: {
      clientDataJSON: Core.base64url.encode(clientDataJSON),
      attestationObject: Core.base64url.encode(attObjBuf),
    },
    clientExtensionResults: {},
    // expose for downstream test assembly
    _privateKey: privateKey,
    _publicKey: publicKey,
    _authData: authData,
    _clientDataJSON: clientDataJSON,
    _coseBuffer: coseBuffer,
  };
}

function makeAuthenticationResponse({ rpId, origin, challenge, credentialId, privateKey, counter = 1 }) {
  const authData = makeAuthData({
    rpId,
    flags: 0x01, // UP only, no attested data
    signCount: counter,
    credentialId: Buffer.alloc(0),
    coseBuffer: Buffer.alloc(0),
  });
  const clientDataJSON = makeClientData({ type: 'webauthn.get', challenge, origin });
  const signature = sign(privateKey, authData, clientDataJSON);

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

module.exports = {
  cborEncodeMap,
  makeP256Credential,
  makeAuthData,
  makeClientData,
  makeRegistrationResponse,
  makeAuthenticationResponse,
  sign,
};
