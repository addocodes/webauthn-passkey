const crypto = require('crypto');

class Cose {
  static toPublicKey(coseKey) {
    const kty = coseKey[1];
    if (kty === 2) return Cose._ec2ToKeyObject(coseKey);
    if (kty === 3) return Cose._rsaToKeyObject(coseKey);
    throw new Error(`Unsupported COSE kty: ${kty}`);
  }

  // ==================== EC2 (P-256) ====================

  static _ec2ToKeyObject(coseKey) {
    const crv = coseKey[-1];
    if (crv !== 1) throw new Error('Only P-256 (crv=1) supported');
    const uncompressed = Buffer.concat([
      Buffer.from([0x04]),
      coseKey[-2],
      coseKey[-3],
    ]);
    return crypto.createPublicKey({
      key: Cose.ecPointToSpki(uncompressed),
      format: 'der',
      type: 'spki',
    });
  }

  /** Wrap a raw uncompressed P-256 point in SPKI DER. */
  static ecPointToSpki(point) {
    const prefix = Buffer.from([
      0x30, 0x59, 0x30, 0x13,
      0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01,
      0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07,
      0x03, 0x42, 0x00,
    ]);
    return Buffer.concat([prefix, point]);
  }

  // ==================== RSA (RS256) ====================

  /**
   * Build a Node KeyObject from a COSE RSA key.
   * COSE RSA: { 1: 3, 3: -257, -1: <n>, -2: <e> }
   */
  static _rsaToKeyObject(coseKey) {
    const n = coseKey[-1];  // modulus
    const e = coseKey[-2];  // exponent

    if (!n || !e || n.length === 0 || e.length === 0) {
      throw new Error('Malformed RSA COSE key');
    }

    // Strip leading zero bytes (COSE uses unsigned big-endian;
    // JWK wants minimal-length base64url)
    const nTrim = Cose._stripLeadingZeros(n);
    const eTrim = Cose._stripLeadingZeros(e);

    const jwk = {
      kty: 'RSA',
      n: Cose._bufferToBase64url(nTrim),
      e: Cose._bufferToBase64url(eTrim),
    };

    return crypto.createPublicKey({ key: jwk, format: 'jwk' });
  }

  static _stripLeadingZeros(buf) {
    let i = 0;
    while (i < buf.length - 1 && buf[i] === 0) i++;
    return buf.subarray(i);
  }

  static _bufferToBase64url(buf) {
    return Buffer.from(buf).toString('base64')
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
}

module.exports = { Cose };
