const crypto = require('crypto');
const { WebAuthnError } = require('../../errors/WebAuthnError');

async function verifyTpm({ attStmt, authDataRaw, clientDataHash, aaguid, trustStore }) {
  const warnings = [];
  const { ver, alg, sig, certInfo, pubArea, x5c } = attStmt || {};

  if (ver !== '2.0') {
    return { verified: false, reason: `Unsupported TPM version: ${ver}` };
  }

  if (!sig || !certInfo || !pubArea || !Array.isArray(x5c) || x5c.length === 0) {
    return { verified: false, reason: 'TPM attestation missing required fields' };
  }

  const pubAreaBuf = toBuf(pubArea);
  const certInfoBuf = toBuf(certInfo);
  const leaf = new crypto.X509Certificate(toBuf(x5c[0]));

  const signature = toBuf(sig);
  const certInfoOk = verifySignatureForAlg(leaf.publicKey, alg, signature, certInfoBuf);
  if (!certInfoOk) {
    return { verified: false, reason: 'TPM certInfo signature invalid' };
  }

  const expectedExtraData = crypto
    .createHash('sha256')
    .update(Buffer.concat([authDataRaw, clientDataHash]))
    .digest();
  if (!certInfoBuf.includes(expectedExtraData)) {
    return { verified: false, reason: 'TPM extraData mismatch (authData hash not present)' };
  }

  const { AuthData } = require('../../core/AuthData');
  const authData = new AuthData(authDataRaw);
  const coseKey = authData.credentialPublicKey;
  if (!pubAreaMatchesCoseKey(pubAreaBuf, coseKey)) {
    return { verified: false, reason: 'TPM pubArea unique field does not match credential public key' };
  }

  if (trustStore && aaguid) {
    const pem = await trustStore.getForAaguid(aaguid);
    if (!pem) warnings.push(`No trust-store entry for AAGUID ${aaguid}`);
  }

  return { verified: true, trustPath: 'tpm+x5c', warnings };
}

function toBuf(input) {
  if (Buffer.isBuffer(input)) return input;
  if (input instanceof Uint8Array) return Buffer.from(input);
  if (typeof input === 'string') return Buffer.from(input, 'base64');
  return Buffer.from(input);
}

function verifySignatureForAlg(key, alg, signature, data) {
  switch (alg) {
    case -7:   return crypto.verify('sha256', data, { key, dsaEncoding: 'der' }, signature);
    case -35:  return crypto.verify('sha384', data, { key, dsaEncoding: 'der' }, signature);
    case -257: return crypto.verify('sha256', data, key, signature);
    case -8:   return crypto.verify(null, data, key, signature);
    default: throw WebAuthnError.unsupportedAlgorithm(`TPM alg ${alg}`);
  }
}

function pubAreaMatchesCoseKey(pubAreaBuf, coseKey) {
  if (!coseKey) return false;
  if (coseKey[-2] && coseKey[-3]) return pubAreaBuf.includes(coseKey[-2]);
  if (coseKey[-1]) return pubAreaBuf.includes(coseKey[-1]);
  return false;
}

module.exports = { verifyTpm };
