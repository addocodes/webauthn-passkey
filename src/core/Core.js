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

  static sha384(data) {
    return crypto.createHash('sha384').update(data).digest();
  }

  static verifySignature(publicKeyDer, signature, signedData) {
    const key = crypto.createPublicKey({
      key: publicKeyDer,
      format: 'der',
      type: 'spki',
    });

    const keyType = key.asymmetricKeyType;

    if (keyType === 'rsa' || keyType === 'rsa-pss') {
      return crypto.verify('sha256', signedData, key, signature);
    }

    if (keyType === 'ed25519') {
      return crypto.verify(null, signedData, key, signature);
    }

    if (keyType === 'ec') {
      const curve = key.asymmetricKeyDetails?.namedCurve || 'prime256v1';

      if (curve === 'prime256v1' || curve === 'secp256r1') {
        return crypto.verify(
          'sha256',
          signedData,
          { key, dsaEncoding: 'der' },
          signature
        );
      }

      if (curve === 'secp384r1') {
        return crypto.verify(
          'sha384',
          signedData,
          { key, dsaEncoding: 'der' },
          signature
        );
      }

      throw WebAuthnError.unsupportedAlgorithm(
        `Unsupported EC curve: ${curve}`
      );
    }

    throw WebAuthnError.unsupportedAlgorithm(
      `Unsupported key type: ${keyType}`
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
    const buf = Base64Url.decode(attestationObjectB64);
    const attObj = Cbor.decode(buf);

    if (!attObj || typeof attObj !== 'object') {
      throw new Error('parseAttestation: decoded attestationObject is not an object');
    }

    if (!attObj.authData || !Buffer.isBuffer(attObj.authData)) {
      throw new Error(
        'parseAttestation: attestationObject has no authData buffer. ' +
        'Decoded keys: ' + Object.keys(attObj).join(', ')
      );
    }

    const authData = new AuthData(attObj.authData);
    return { attObj, authData };
  }
}

module.exports = { Core };
