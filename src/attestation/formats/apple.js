const crypto = require('crypto');

async function verifyApple({ attStmt, authDataRaw, clientDataHash }) {
  const warnings = [];
  const { x5c } = attStmt || {};

  if (!Array.isArray(x5c) || x5c.length < 1) {
    return { verified: false, reason: 'apple attestation missing x5c chain' };
  }

  const leaf = new crypto.X509Certificate(toBuf(x5c[0]));

  const expected = crypto
    .createHash('sha256')
    .update(Buffer.concat([authDataRaw, clientDataHash]))
    .digest();

  const ext = extractAppleNonceExtension(leaf);
  if (!ext) {
    return { verified: false, reason: 'apple attestation nonce extension not found' };
  }
  if (!ext.includes(expected)) {
    return { verified: false, reason: 'apple attestation nonce mismatch' };
  }

  return { verified: true, trustPath: 'apple+x5c', warnings };
}

function toBuf(input) {
  if (Buffer.isBuffer(input)) return input;
  if (input instanceof Uint8Array) return Buffer.from(input);
  if (typeof input === 'string') return Buffer.from(input, 'base64');
  return Buffer.from(input);
}

function extractAppleNonceExtension(cert) {
  const der = cert.raw;
  const oidBytes = Buffer.from([0x2a, 0x86, 0x48, 0x86, 0xf7, 0x63, 0x64, 0x08, 0x02]);
  const idx = der.indexOf(oidBytes);
  if (idx === -1) return null;
  const start = idx + oidBytes.length;
  const end = Math.min(start + 128, der.length);
  return der.subarray(start, end);
}

module.exports = { verifyApple };
