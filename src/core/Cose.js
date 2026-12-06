const crypto = require('crypto');

class Cose {
  static toPublicKey(coseKey) {
    const kty = coseKey[1];
    if (kty === 2) return Cose._ec2ToKeyObject(coseKey);
    if (kty === 3) throw new Error('RSA (kty=3) not yet supported');
    throw new Error(`Unsupported COSE kty: ${kty}`);
  }

  static _ec2ToKeyObject(coseKey) {
    const crv = coseKey[-1];
    if (crv !== 1) throw new Error('Only P-256 (crv=1) supported');
    const uncompressed = Buffer.concat([Buffer.from([0x04]), coseKey[-2], coseKey[-3]]);
    return crypto.createPublicKey({
      key: Cose.ecPointToSpki(uncompressed),
      format: 'der',
      type: 'spki',
    });
  }

  static ecPointToSpki(point) {
    const prefix = Buffer.from([
      0x30, 0x59, 0x30, 0x13,
      0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01,
      0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07,
      0x03, 0x42, 0x00,
    ]);
    return Buffer.concat([prefix, point]);
  }
}

module.exports = { Cose };
