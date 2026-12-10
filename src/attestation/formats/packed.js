const crypto = require('crypto');
const { WebAuthnError } = require('../../errors/WebAuthnError');

async function verifyPacked({ attStmt, authDataRaw, clientDataHash, aaguid, trustStore }) {
  const warnings = [];
  const { alg, sig, x5c } = attStmt || {};

  if (!sig) {
    return { verified: false, reason: 'packed attestation missing "sig"' };
  }

  let verifyKey;
  let trustPath = null;

  if (Array.isArray(x5c) && x5c.length > 0) {
    const leafBuf = toBuf(x5c[0]);
    const leaf = new crypto.X509Certificate(leafBuf);
    verifyKey = leaf.publicKey;
    trustPath = 'packed+x5c';

    if (trustStore && aaguid) {
      const pem = await trustStore.getForAaguid(aaguid);
      if (!pem) {
        warnings.push(`No trust-store entry for AAGUID ${aaguid}`);
      }
    }
  } else {
    try {
      const { AuthData } = require('../../core/AuthData');
      const { Cose } = require('../../core/Cose');
      const authData = new AuthData(authDataRaw);

      if (!authData.credentialPublicKey) {
        return {
          verified: false,
          reason: 'packed self-attestation: authData has no credential public key',
        };
      }

      verifyKey = Cose.toPublicKey(authData.credentialPublicKey);
      trustPath = 'packed+self';
    } catch (err) {
      return {
        verified: false,
        reason: `packed self-attestation: failed to extract public key — ${err.message}`,
      };
    }
  }

  const signedData = Buffer.concat([authDataRaw, clientDataHash]);
  const signature = toBuf(sig);

  const ok = verifySignatureForAlg(verifyKey, alg, signature, signedData);
  if (!ok) {
    return { verified: false, reason: 'packed attestation signature invalid' };
  }

  return { verified: true, trustPath, warnings };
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
    default:
      throw WebAuthnError.unsupportedAlgorithm(`packed attestation alg ${alg}`);
  }
}

module.exports = { verifyPacked };
