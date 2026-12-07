const crypto = require('crypto');
const { Base64Url } = require('./Base64Url');
const { Cbor } = require('./Cbor');
const { Cose } = require('./Cose');
const { AuthData } = require('./AuthData');
const { WebAuthnError } = require('../errors/WebAuthnError');

class Core {
  static base64url = Base64Url;
  static cbor = Cbor;
  static cose = Cose;
  static AuthData = AuthData;

  static randomChallenge() {
    return Base64Url.encode(crypto.randomBytes(32));
  }

  static sha256(data) {
    return crypto.createHash('sha256').update(data).digest();
  }

  /**
   * Verify a WebAuthn signature.
   * Branches on the public key's type:
   *   - EC  (P-256, ES256) → ECDSA signature, DER-encoded
   *   - RSA (RS256)        → PKCS#1 v1.5 signature, raw bytes
   */
  static verifySignature(publicKeyDer, signature, signedData) {
    const key = crypto.createPublicKey({
      key: publicKeyDer,
      format: 'der',
      type: 'spki',
    });

    if (key.asymmetricKeyType === 'rsa' || key.asymmetricKeyType === 'rsa-pss') {
      // RS256 — PKCS#1 v1.5 with SHA-256 (rsa-pss also uses SHA-256 here)
      return crypto.verify('sha256', signedData, key, signature);
    }

    // ES256 — ECDSA, DER-encoded signature
    return crypto.verify(
      'sha256',
      signedData,
      { key, dsaEncoding: 'der' },
      signature
    );
  }

  static verifyClientData(clientDataJsonB64, { challenge, type, origins }) {
    const json = Base64Url.decode(clientDataJsonB64).toString('utf8');
    const cd = JSON.parse(json);
    if (cd.challenge !== challenge) throw WebAuthnError.challengeMismatch();
    if (cd.type !== type) throw WebAuthnError.malformed('Wrong clientData type');
    const allowed = Array.isArray(origins) ? origins : [origins];
    if (!allowed.includes(cd.origin)) throw WebAuthnError.originMismatch();
    return cd;
  }

  static parseAttestation(attestationObjectB64) {
    const attObj = Cbor.decode(Base64Url.decode(attestationObjectB64));
    const authData = new AuthData(attObj.authData);
    return { attObj, authData };
  }
}

module.exports = { Core };
