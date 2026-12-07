const crypto = require('crypto');
const { Core } = require('../../src/core/Core');

// ==================== CBOR encoder ====================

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

  const encodeBytes = (buf) => Buffer.concat([encodeLength(2, buf.length), buf]);

  const encodeValue = (v) => {
    if (typeof v === 'number') return encodeInt(v);
    if (Buffer.isBuffer(v)) return encodeBytes(v);
    throw new Error('Unsupported fixture value: ' + v);
  };

  const parts = [encodeLength(5, entries.length)];
  for (const [k, v] of entries) parts.push(encodeInt(k), encodeValue(v));
  return Buffer.concat(parts);
}

// ==================== Credential factories ====================

function makeP256Credential() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  const x = Buffer.from(jwk.x, 'base64url');
  const y = Buffer.from(jwk.y, 'base64url');

  const coseBuffer = cborEncodeMap([
    [1, 2], [3, -7], [-1, 1], [-2, x], [-3, y],
  ]);

  return {
    publicKey,
    privateKey,
    coseObj: { 1: 2, 3: -7, [-1]: 1, [-2]: x, [-3]: y },
    coseBuffer,
    spki: publicKey.export({ format: 'der', type: 'spki' }),
    alg: -7,
  };
}

function makeP384Credential() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-384' });
  const jwk = publicKey.export({ format: 'jwk' });
  const x = Buffer.from(jwk.x, 'base64url');
  const y = Buffer.from(jwk.y, 'base64url');

  const coseBuffer = cborEncodeMap([
    [1, 2], [3, -35], [-1, 2], [-2, x], [-3, y],
  ]);

  return {
    publicKey,
    privateKey,
    coseObj: { 1: 2, 3: -35, [-1]: 2, [-2]: x, [-3]: y },
    coseBuffer,
    spki: publicKey.export({ format: 'der', type: 'spki' }),
    alg: -35,
  };
}

function makeRSACredential() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = publicKey.export({ format: 'jwk' });
  const n = Buffer.from(jwk.n, 'base64url');
  const e = Buffer.from(jwk.e, 'base64url');

  const coseBuffer = cborEncodeMap([
    [1, 3], [3, -257], [-1, n], [-2, e],
  ]);

  return {
    publicKey,
    privateKey,
    coseObj: { 1: 3, 3: -257, [-1]: n, [-2]: e },
    coseBuffer,
    spki: publicKey.export({ format: 'der', type: 'spki' }),
    alg: -257,
  };
}

function makeEdDSACredential() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const jwk = publicKey.export({ format: 'jwk' });
  const x = Buffer.from(jwk.x, 'base64url');

  const coseBuffer = cborEncodeMap([
    [1, 1], [3, -8], [-1, 6], [-2, x],
  ]);

  return {
    publicKey,
    privateKey,
    coseObj: { 1: 1, 3: -8, [-1]: 6, [-2]: x },
    coseBuffer,
    spki: publicKey.export({ format: 'der', type: 'spki' }),
    alg: -8,
  };
}

// ==================== authData helpers ====================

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

function makeRegistrationResponse({ rpId, origin, challenge, credentialId, credential }) {
  const cred = credential ?? makeP256Credential();
  const authData = makeAuthData({
    rpId,
    flags: 0x45,
    credentialId,
    coseBuffer: cred.coseBuffer,
  });
  const clientDataJSON = makeClientData({ type: 'webauthn.create', challenge, origin });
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
    _privateKey: cred.privateKey,
    _publicKey: cred.publicKey,
    _alg: cred.alg,
  };
}

function makeAuthenticationResponse({
  rpId,
  origin,
  challenge,
  credentialId,
  privateKey,
  counter = 1,
  alg = -7,
}) {
  const authData = makeAuthData({
    rpId,
    flags: 0x01,
    signCount: counter,
    credentialId: Buffer.alloc(0),
    coseBuffer: Buffer.alloc(0),
  });
  const clientDataJSON = makeClientData({ type: 'webauthn.get', challenge, origin });
  const clientDataHash = Core.sha256(clientDataJSON);
  const signedData = Buffer.concat([authData, clientDataHash]);

  let signature;
  if (alg === -8) {
    signature = crypto.sign(null, signedData, privateKey);
  } else if (alg === -35) {
    signature = crypto.sign('sha384', signedData, {
      key: privateKey,
      dsaEncoding: 'der',
    });
  } else if (alg === -257) {
    signature = crypto.sign('sha256', signedData, privateKey);
  } else {
    signature = crypto.sign('sha256', signedData, {
      key: privateKey,
      dsaEncoding: 'der',
    });
  }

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
  makeP384Credential,
  makeRSACredential,
  makeEdDSACredential,
  makeAuthData,
  makeClientData,
  buildAttestationObject,
  makeRegistrationResponse,
  makeAuthenticationResponse,
};
