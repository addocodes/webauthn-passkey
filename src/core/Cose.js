const crypto = require('crypto');

class Cose {
  static ALGORITHMS = {
    [-7]:   { name: 'ES256', kty: 2, crv: 1, curve: 'P-256', hash: 'sha256', type: 'ec' },
    [-35]:  { name: 'ES384', kty: 2, crv: 2, curve: 'P-384', hash: 'sha384', type: 'ec' },
    [-257]: { name: 'RS256', kty: 3, hash: 'sha256', type: 'rsa' },
    [-8]:   { name: 'EdDSA', kty: 1, crv: 6, hash: null, type: 'ed25519' },
  };

  static toPublicKey(coseKey) {
    if (!coseKey || typeof coseKey !== 'object') {
      throw new Error(
        'Cose.toPublicKey: expected a decoded COSE_Key object, got ' +
        (coseKey === null ? 'null' : typeof coseKey)
      );
    }

    const kty = coseKey[1];
    if (kty === undefined) {
      throw new Error(
        'Cose.toPublicKey: COSE_Key is missing kty (key 1). ' +
        'Decoded value: ' + JSON.stringify(coseKey)
      );
    }

    if (kty === 1) return Cose._okpToKeyObject(coseKey);
    if (kty === 2) return Cose._ec2ToKeyObject(coseKey);
    if (kty === 3) return Cose._rsaToKeyObject(coseKey);
    throw new Error(`Cose.toPublicKey: unsupported COSE kty=${kty}`);
  }

  static algorithmFromKey(coseKey) {
    if (!coseKey || typeof coseKey !== 'object') {
      throw new Error('Cose.algorithmFromKey: invalid COSE_Key');
    }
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

  static _ec2ToKeyObject(coseKey) {
    const crv = coseKey[-1];
    const x = coseKey[-2];
    const y = coseKey[-3];

    if (!x || !y) {
      throw new Error('Cose.toPublicKey: EC2 key missing x or y coordinate');
    }
    if (x.length !== y.length) {
      throw new Error('Cose.toPublicKey: EC2 x and y coordinate lengths differ');
    }

    let curve;
    if (crv === 1) curve = 'P-256';
    else if (crv === 2) curve = 'P-384';
    else {
      throw new Error(
        `Cose.toPublicKey: only P-256 (crv=1) and P-384 (crv=2) supported, got crv=${crv}`
      );
    }

    const uncompressed = Buffer.concat([Buffer.from([0x04]), x, y]);
    return crypto.createPublicKey({
      key: Cose.ecPointToSpki(uncompressed, curve),
      format: 'der',
      type: 'spki',
    });
  }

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

  static _rsaToKeyObject(coseKey) {
    const n = coseKey[-1];
    const e = coseKey[-2];
    if (!n || !e || n.length === 0 || e.length === 0) {
      throw new Error(
        'Cose.toPublicKey: malformed RSA COSE key (missing modulus or exponent)'
      );
    }
    const nTrim = Cose._stripLeadingZeros(n);
    const eTrim = Cose._stripLeadingZeros(e);
    return crypto.createPublicKey({
      key: {
        kty: 'RSA',
        n: Cose._bufferToBase64url(nTrim),
        e: Cose._bufferToBase64url(eTrim),
      },
      format: 'jwk',
    });
  }

  static _okpToKeyObject(coseKey) {
    const crv = coseKey[-1];
    if (crv !== 6) {
      throw new Error(
        `Cose.toPublicKey: only Ed25519 (crv=6) supported, got crv=${crv}`
      );
    }
    const x = coseKey[-2];
    if (!x || x.length !== 32) {
      throw new Error(
        'Cose.toPublicKey: malformed Ed25519 key (expected 32-byte x)'
      );
    }
    return crypto.createPublicKey({
      key: { kty: 'OKP', crv: 'Ed25519', x: Cose._bufferToBase64url(x) },
      format: 'jwk',
    });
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
