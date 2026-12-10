const crypto = require('crypto');

async function verifyFidoU2f({ attStmt, authDataRaw, clientDataHash }) {
  const warnings = [];
  const { sig, x5c } = attStmt || {};

  if (!Array.isArray(x5c) || x5c.length < 1) {
    return { verified: false, reason: 'fido-u2f attestation missing x5c' };
  }

  const leaf = new crypto.X509Certificate(toBuf(x5c[0]));

  const { AuthData } = require('../../core/AuthData');
  const authData = new AuthData(authDataRaw);
  const coseKey = authData.credentialPublicKey;

  if (!coseKey || !coseKey[-2] || !coseKey[-3]) {
    return { verified: false, reason: 'fido-u2f requires EC2 P-256 key' };
  }

  const publicKeyU2F = Buffer.concat([
    Buffer.from([0x04]),
    coseKey[-2],
    coseKey[-3],
  ]);

  const rpIdHash = authData.rpIdHash;
  const signedData = Buffer.concat([
    Buffer.from([0x00]),
    rpIdHash,
    clientDataHash,
    authData.credentialId,
    publicKeyU2F,
  ]);

  const ok = crypto.verify(
    'sha256',
    signedData,
    { key: leaf.publicKey, dsaEncoding: 'der' },
    toBuf(sig)
  );
  if (!ok) {
    return { verified: false, reason: 'fido-u2f signature invalid' };
  }

  return { verified: true, trustPath: 'fido-u2f+x5c', warnings };
}

function toBuf(input) {
  if (Buffer.isBuffer(input)) return input;
  if (input instanceof Uint8Array) return Buffer.from(input);
  if (typeof input === 'string') return Buffer.from(input, 'base64');
  return Buffer.from(input);
}

module.exports = { verifyFidoU2f };
