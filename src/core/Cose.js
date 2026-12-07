const crypto = require('crypto');

/**
 * COSE_Key → Node KeyObject conversion.
 *
 * Supports all WebAuthn algorithms:
 *   - ES256 (-7)   EC2 P-256 + SHA-256
 *   - ES384 (-35)  EC2 P-384 + SHA-384
 *   - RS256 (-257) RSA PKCS#1 v1.5 + SHA-256
 *   - EdDSA (-8)   Ed25519
 */
class Cose {
  /**
   * WebAuthn algorithm identifier → Node crypto configuration.
   */
  static ALGORITHMS = {
    [-7]: {
      name: 'ES256',
      kty: 2,
      crv: 1,
      curve: 'P-256',
      hash: 'sha256',
      type: 'ec',
    },
    [-35]: {
      name: 'ES384',
      kty: 2,
      crv: 2,
      curve: 'P-384',
      hash: 'sha384',
      type: 'ec',
    },
    [-257]: {
      name: 'RS256',
      kty: 3,
      hash: 'sha256',
      type: 'rsa',
    },
    [-8]: {
      name: 'EdDSA',
      kty: 1,
      crv: 6,
      hash: null,
      type: 'ed25519',
    },
  };

  /**
   * Convert a decoded COSE_Key into a Node KeyObject.
   *
   * @param {Record<number, any>} coseKey
   * @returns {crypto.KeyObject}
   */
  static toPublicKey(coseKey) {
    const kty = coseKey[1];
    if (kty === 1) return Cose._okpToKeyObject(coseKey);
    if (kty === 2) return Cose._ec2ToKeyObject(coseKey);
    if (kty === 3) return Cose._rsaToKeyObject(coseKey);
    throw new Error(`Unsupported COSE kty: ${kty}`);
  }

  /**
   * Detect the WebAuthn algorithm from a COSE_Key.
   *
   * @param {Record<number, any>} coseKey
   * @returns {{ alg: number, name: string, hash: string | null, type: string, kty: number, crv?: number, curve?: string }}
   */
  static algorithmFromKey(coseKey) {
    const kty = coseKey[1];
    const alg = coseKey[3];

    if (alg !== undefined && Cose.ALGORITHMS[alg]) {
      return { alg, ...Cose.ALGORITHMS[alg] };
    }

    if (kty === 1) return { alg: -8, ...Cose.ALGORITHMS[-8] };
    if (kty === 2) {
      const crv = coseKey[-1];
      if (crv === 1) return { alg: -7, ...Cose.ALGORITHMS[-7] };
      if (crv === 2) return { alg: -35, ...Cose.ALGORITHMS[-35] };
      throw new Error(`Unsupported EC curve (crv=${crv})`);
    }
    if (kty === 3) return { alg: -257, ...Cose.ALGORITHMS[-257] };

    throw new Error(`Unsupported COSE kty: ${kty}`);
  }

  // ==================== EC2 (ES256, ES384) ====================

  static _ec2ToKeyObject(coseKey) {
    const crv = coseKey[-1];
    const x = coseKey[-2];
    const y = coseKey[-3];

    if (!x || !y) throw new Error('Malformed EC2 COSE key');

    let curve;
    if (crv === 1) curve = 'P-256';
    else if (crv === 2) curve = 'P-384';
    else throw new Error(`Only P-256 (crv=1) and P-384 (crv=2) supported`);

    const uncompressed = Buffer.concat([Buffer.from([0x04]), x, y]);

    return crypto.createPublicKey({
      key: Cose.ecPointToSpki(uncompressed, curve),
      format: 'der',
      type: 'spki',
    });
  }

  /**
   * Wrap a raw uncompressed EC point in SPKI DER.
   *
   * @param {Buffer} point   Uncompressed point (0x04 || X || Y)
   * @param {string} [curve] 'P-256' (default) or 'P-384'
   * @returns {Buffer}
   */
  static ecPointToSpki(point, curve = 'P-256') {
    if (curve === 'P-256') {
      const prefix = Buffer.from([
        0x30, 0x59, 0x30, 0x13,
        0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01,
        0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07,
        0x03, 0x42, 0x00,
      ]);
      return Buffer.concat([prefix, point]);
    }

    if (curve === 'P-384') {
      const prefix = Buffer.from([
        0x30, 0x76, 0x30, 0x10,
        0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01,
        0x06, 0x05, 0x2b, 0x81, 0x04, 0x00, 0x22,
        0x03, 0x62, 0x00,
      ]);
      return Buffer.concat([prefix, point]);
    }

    throw new Error(`Unsupported EC curve: ${curve}`);
  }

  // ==================== RSA (RS256) ====================

  static _rsaToKeyObject(coseKey) {
    const n = coseKey[-1];
    const e = coseKey[-2];

    if (!n || !e || n.length === 0 || e.length === 0) {
      throw new Error('Malformed RSA COSE key');
    }

    const nTrim = Cose._stripLeadingZeros(n);
    const eTrim = Cose._stripLeadingZeros(e);

    const jwk = {
      kty: 'RSA',
      n: Cose._bufferToBase64url(nTrim),
      e: Cose._bufferToBase64url(eTrim),
    };

    return crypto.createPublicKey({ key: jwk, format: 'jwk' });
  }

  // ==================== OKP (EdDSA / Ed25519) ====================

  static _okpToKeyObject(coseKey) {
    const crv = coseKey[-1];
    if (crv !== 6) {
      throw new Error(`Only Ed25519 (crv=6) supported, got crv=${crv}`);
    }

    const x = coseKey[-2];
    if (!x || x.length !== 32) {
      throw new Error('Malformed Ed25519 COSE key (expected 32-byte x)');
    }

    const jwk = {
      kty: 'OKP',
      crv: 'Ed25519',
      x: Cose._bufferToBase64url(x),
    };

    return crypto.createPublicKey({ key: jwk, format: 'jwk' });
  }

  // ==================== Helpers ====================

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
