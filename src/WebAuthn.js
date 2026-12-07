const crypto = require('crypto');
const { Core } = require('./core/Core');
const { ChallengeManager } = require('./ChallengeManager');
const { WebAuthnError } = require('./errors/WebAuthnError');

class WebAuthn {
  constructor({ rpName, rpId, origin, storage, challengeTimeout = 60000 }) {
    if (!rpName || !rpId || !origin) throw new Error('rpName, rpId, origin required');
    if (!storage) throw new Error('storage adapter required');

    this.rpName = rpName;
    this.rpId = rpId;
    this.origins = Array.isArray(origin) ? origin : [origin];
    this.storage = storage;
    this.challenges = new ChallengeManager({ storage, timeout: challengeTimeout });
  }

  // ==================== REGISTRATION ====================

  async generateRegistrationOptions({ username, displayName, userId } = {}) {
    if (!username) throw WebAuthnError.malformed('username required');

    let user = await this.storage.getUserByUsername(username);
    if (!user) {
      const uid = userId ?? crypto.randomBytes(16);
      user = await this.storage.saveUser({ id: uid, username });
    }

    const { key: challengeKey, challenge } = await this.challenges.issue({
      username,
      type: 'register',
    });

    const excludeCredentials = (user.credentials ?? []).map((c) => ({
      type: 'public-key',
      id: Core.base64url.encode(c.id),
    }));

    return {
      challengeKey,
      publicKey: {
        challenge,
        rp: { name: this.rpName, id: this.rpId },
        user: {
          id: Core.base64url.encode(Buffer.from(user.id)),
          name: username,
          displayName: displayName || username,
        },
        // Advertise all four algorithms. Browsers/authenticators pick the
        // first one they support, which maximises compatibility:
        //   ES256 (-7)   — P-256 ECDSA (default for most authenticators)
        //   RS256 (-257) — RSA (Windows Hello, TPM 2.0)
        //   ES384 (-35)  — P-384 ECDSA
        //   EdDSA (-8)   — Ed25519
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
          { type: 'public-key', alg: -35 },
          { type: 'public-key', alg: -8 },
        ],
        timeout: this.challenges.timeout,
        attestation: 'none',
        excludeCredentials,
        authenticatorSelection: {
          residentKey: 'preferred',
          userVerification: 'preferred',
        },
      },
    };
  }

  async verifyRegistration({ challengeKey, response, username }) {
    const stored = await this.challenges.consume(challengeKey, 'register');

    Core.verifyClientData(response.response.clientDataJSON, {
      challenge: stored.challenge,
      type: 'webauthn.create',
      origins: this.origins,
    });

    const { authData } = Core.parseAttestation(response.response.attestationObject);
    if (!authData.verifyRpId(this.rpId)) throw WebAuthnError.rpIdMismatch();
    if (!authData.hasAttestedData) throw WebAuthnError.malformed('No attested credential data');

    const publicKey = Core.cose.toPublicKey(authData.credentialPublicKey);

    await this.storage.saveCredential({
      username: username || stored.username,
      credentialId: authData.credentialId,
      publicKey: publicKey.export({ format: 'der', type: 'spki' }),
      counter: authData.signCount,
    });

    return { verified: true, username: username || stored.username };
  }

  // ==================== LOGIN ====================

  async generateLoginOptions({ username } = {}) {
    if (!username) throw WebAuthnError.malformed('username required');

    const user = await this.storage.getUserByUsername(username);
    if (!user || user.credentials.length === 0) throw WebAuthnError.userNotFound();

    const { key: challengeKey, challenge } = await this.challenges.issue({
      username,
      type: 'login',
    });

    return {
      challengeKey,
      publicKey: {
        challenge,
        rpId: this.rpId,
        timeout: this.challenges.timeout,
        userVerification: 'preferred',
        allowCredentials: user.credentials.map((c) => ({
          type: 'public-key',
          id: Core.base64url.encode(c.id),
        })),
      },
    };
  }

  async verifyLogin({ challengeKey, response, username }) {
    const stored = await this.challenges.consume(challengeKey, 'login');
    const name = username || stored.username;

    const user = await this.storage.getUserByUsername(name);
    if (!user) throw WebAuthnError.userNotFound();

    Core.verifyClientData(response.response.clientDataJSON, {
      challenge: stored.challenge,
      type: 'webauthn.get',
      origins: this.origins,
    });

    const cred = user.credentials.find(
      (c) => Core.base64url.encode(c.id) === response.id
    );
    if (!cred) throw WebAuthnError.unknownCredential();

    const authenticatorData = Core.base64url.decode(response.response.authenticatorData);
    const clientDataHash = Core.sha256(Core.base64url.decode(response.response.clientDataJSON));
    const signedData = Buffer.concat([authenticatorData, clientDataHash]);
    const signature = Core.base64url.decode(response.response.signature);

    if (!Core.verifySignature(cred.publicKey, signature, signedData)) {
      throw WebAuthnError.invalidSignature();
    }

    const authData = new Core.AuthData(authenticatorData);
    if (!authData.verifyRpId(this.rpId)) throw WebAuthnError.rpIdMismatch();

    if (cred.counter > 0 && authData.signCount > 0 && authData.signCount <= cred.counter) {
      throw WebAuthnError.counterRegression();
    }
    await this.storage.updateCredentialCounter(name, cred.id, authData.signCount);

    return { verified: true, username: name };
  }
}

module.exports = { WebAuthn };
