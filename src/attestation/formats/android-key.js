const crypto = require('crypto');

async function verifyAndroidKey({ attStmt, authDataRaw, clientDataHash }) {
  const warnings = [];
  const { alg, sig, x5c } = attStmt || {};

  if (!Array.isArray(x5c) || x5c.length < 1) {
    return { verified: false, reason: 'android-key attestation missing x5c chain' };
  }

  const leaf = new crypto.X509Certificate(toBuf(x5c[0]));

  const signedData = Buffer.concat([authDataRaw, clientDataHash]);
  const ok = verifySignatureForAlg(leaf.publicKey, alg, toBuf(sig), signedData);
  if (!ok) {
    return { verified: false, reason: 'android-key attestation signature invalid' };
  }

  const ext = extractAndroidKeyExtension(leaf);
  if (!ext) {
    warnings.push('Android Key attestation extension not found in certificate');
  } else {
    const expected = crypto
      .createHash('sha256')
      .update(signedData)
      .digest();
    if (!ext.includes(expected)) {
      return { verified: false, reason: 'android-key attestation challenge mismatch' };
    }
  }

  return { verified: true, trustPath: 'android-key+x5c', warnings };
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
    default: return false;
  }
}

function extractAndroidKeyExtension(cert) {
  const der = cert.raw;
  const oidBytes = Buffer.from([0x2b, 0x06, 0x01, 0x04, 0x01, 0xd6, 0x79, 0x02, 0x01, 0x11]);
  const idx = der.indexOf(oidBytes);
  if (idx === -1) return null;
  const start = idx + oidBytes.length;
  const end = Math.min(start + 512, der.length);
  return der.subarray(start, end);
}

module.exports = { verifyAndroidKey };
