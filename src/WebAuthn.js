const crypto = require('crypto');
const { Core } = require('./core/Core');
const { ChallengeManager } = require('./ChallengeManager');
const { WebAuthnError } = require('./errors/WebAuthnError');
const { CounterPolicy } = require('./security/CounterPolicy');
const { UserVerifier } = require('./security/UserVerifier');
const { ChallengeBinder } = require('./security/ChallengeBinder');
const { RateLimiter } = require('./security/RateLimiter');
const { HookRunner } = require('./hooks/HookRunner');
const { AttestationVerifier } = require('./attestation/AttestationVerifier');
const { TrustStore } = require('./attestation/TrustStore');

class WebAuthn {
  constructor({
    rpName, rpId, origin, storage,
    challengeTimeout = 60000,
    userVerification = 'preferred',
    counterPolicy = 'relaxed',
    challengeBinding = 'none',
    rateLimits = null,
    rateLimitStore = null,
    hooks = {},
    logger = console,
    attestation = 'none',
    trustStore = null,
    allowedAaguids = [],
    requireAttestation = false,
  } = {}) {
    if (!rpName || !rpId || !origin) throw new Error('rpName, rpId, origin required');
    if (!storage) throw new Error('storage adapter required');

    this.rpName = rpName;
    this.rpId = rpId;
    this.origins = Array.isArray(origin) ? origin : [origin];
    this.storage = storage;
    this.challenges = new ChallengeManager({ storage, timeout: challengeTimeout });

    this.userVerifier = new UserVerifier(userVerification);
    this.counterPolicy = new CounterPolicy(counterPolicy);
    this.binder = new ChallengeBinder({ mode: challengeBinding });
    this.rateLimiter = rateLimits
      ? new RateLimiter(rateLimits, { store: rateLimitStore })
      : null;
    this.hooks = new HookRunner(hooks);
    this.logger = logger;

    this.attestationMode = attestation;
    this.attestationVerifier = new AttestationVerifier({
      mode: attestation,
      trustStore: trustStore || (attestation !== 'none' ? new TrustStore({ mode: 'auto' }) : null),
      allowedAaguids,
      requireAttestation,
    });
  }

  async generateRegistrationOptions({ username, displayName, userId, ip } = {}) {
    if (this.rateLimiter) await this.rateLimiter.check('registerOptions', { ip, username });
    if (!username) throw WebAuthnError.malformed('username required');

    await this.hooks.emit('onRegistrationAttempt', { username });

    let user = await this.storage.getUserByUsername(username);
    if (!user) {
      const uid = userId ?? crypto.randomBytes(16);
      user = await this.storage.saveUser({ id: uid, username });
    }

    const { key: challengeKey, challenge } = await this.challenges.issue({
      username, type: 'register',
    });

    const excludeCredentials = (user.credentials ?? []).map((c) => ({
      type: 'public-key',
      id: Core.base64url.encode(c.id),
    }));

    const bindingValue = this.binder.mode === 'none'
      ? null
      : this.binder.issue(challengeKey);

    return {
      challengeKey,
      challengeBinding: bindingValue,
      publicKey: {
        challenge,
        rp: { name: this.rpName, id: this.rpId },
        user: {
          id: Core.base64url.encode(Buffer.from(user.id)),
          name: username,
          displayName: displayName || username,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
          { type: 'public-key', alg: -35 },
          { type: 'public-key', alg: -8 },
        ],
        timeout: this.challenges.timeout,
        attestation: this.attestationMode === 'none' ? 'none' : this.attestationMode,
        excludeCredentials,
        authenticatorSelection: {
          residentKey: 'preferred',
          userVerification: this.userVerifier.requirement,
        },
      },
    };
  }

  async verifyRegistration({ challengeKey, response, username, cookies, session, ip } = {}) {
    if (this.rateLimiter) await this.rateLimiter.check('registerVerify', { ip, username });

    const startTime = Date.now();

    try {
      const stored = await this.challenges.consume(challengeKey, 'register');

      if (this.binder.mode !== 'none') {
        this.binder.verify({ challengeKey, cookies, session });
      }

      Core.verifyClientData(response.response.clientDataJSON, {
        challenge: stored.challenge,
        type: 'webauthn.create',
        origins: this.origins,
      });

      let attObj, authData;
      try {
        ({ attObj, authData } = Core.parseAttestation(response.response.attestationObject));
      } catch (err) {
        throw WebAuthnError.malformed(`Failed to parse attestationObject: ${err.message}`);
      }

      if (!authData.verifyRpId(this.rpId)) throw WebAuthnError.rpIdMismatch();
      if (!authData.hasAttestedData) throw WebAuthnError.malformed('No attested credential data');

      this.userVerifier.check(authData);

      if (this.attestationMode !== 'none') {
        const clientDataHash = Core.sha256(Core.base64url.decode(response.response.clientDataJSON));
        const aaguidHex = authData.aaguid ? authData.aaguid.toString('hex') : '00000000000000000000000000000000';

        await this.attestationVerifier.verify({
          attObj,
          authDataRaw: authData.buffer,
          clientDataHash,
          aaguid: aaguidHex,
        });
      }

      const publicKey = Core.cose.toPublicKey(authData.credentialPublicKey);

      const finalUsername = username || stored.username;
      await this.storage.saveCredential({
        username: finalUsername,
        credentialId: authData.credentialId,
        publicKey: publicKey.export({ format: 'der', type: 'spki' }),
        counter: authData.signCount,
        createdAt: new Date(),
        backupEligible: !!(authData.flags & 0x08),
        backupState: !!(authData.flags & 0x10),
        aaguid: authData.aaguid ? authData.aaguid.toString('hex') : null,
      });

      await this.hooks.emit('onRegistrationSuccess', {
        username: finalUsername,
        origin: this.origins[0],
        rpId: this.rpId,
        aaguid: authData.aaguid ? authData.aaguid.toString('hex') : undefined,
        durationMs: Date.now() - startTime,
      });

      return { verified: true, username: finalUsername };
    } catch (err) {
      await this.hooks.emit('onRegistrationFailure', {
        username,
        error: err,
        durationMs: Date.now() - startTime,
      });
      throw err;
    }
  }

  async generateLoginOptions({ username, ip } = {}) {
    if (this.rateLimiter) await this.rateLimiter.check('loginOptions', { ip, username });
    if (!username) throw WebAuthnError.malformed('username required');

    await this.hooks.emit('onLoginAttempt', { username });

    const user = await this.storage.getUserByUsername(username);
    if (!user || user.credentials.length === 0) throw WebAuthnError.userNotFound();

    const { key: challengeKey, challenge } = await this.challenges.issue({
      username, type: 'login',
    });

    const bindingValue = this.binder.mode === 'none'
      ? null
      : this.binder.issue(challengeKey);

    return {
      challengeKey,
      challengeBinding: bindingValue,
      publicKey: {
        challenge,
        rpId: this.rpId,
        timeout: this.challenges.timeout,
        userVerification: this.userVerifier.requirement,
        allowCredentials: user.credentials.map((c) => ({
          type: 'public-key',
          id: Core.base64url.encode(c.id),
        })),
      },
    };
  }

  async verifyLogin({ challengeKey, response, username, cookies, session, ip } = {}) {
    if (this.rateLimiter) await this.rateLimiter.check('loginVerify', { ip, username });

    const startTime = Date.now();

    try {
      const stored = await this.challenges.consume(challengeKey, 'login');
      const name = username || stored.username;

      if (this.binder.mode !== 'none') {
        this.binder.verify({ challengeKey, cookies, session });
      }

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

      this.userVerifier.check(authData);

      const counterResult = this.counterPolicy.check(cred.counter, authData.signCount);
      if (counterResult.warn) this.logger.warn?.(counterResult.warn, { username: name });

      await this.storage.updateCredentialCounter(name, cred.id, authData.signCount);

      await this.hooks.emit('onLoginSuccess', {
        username: name,
        origin: this.origins[0],
        rpId: this.rpId,
        algorithm: this._detectAlgorithm(cred.publicKey),
        durationMs: Date.now() - startTime,
      });

      return { verified: true, username: name };
    } catch (err) {
      await this.hooks.emit('onLoginFailure', {
        username,
        error: err,
        durationMs: Date.now() - startTime,
      });
      throw err;
    }
  }

  async listCredentials({ username } = {}) {
    if (!username) throw WebAuthnError.malformed('username required');
    if (typeof this.storage.listCredentials !== 'function') {
      throw WebAuthnError.malformed('Storage adapter does not implement listCredentials()');
    }
    return this.storage.listCredentials(username) || [];
  }

  async removeCredential({ username, credentialId } = {}) {
    if (!username) throw WebAuthnError.malformed('username required');
    if (!credentialId) throw WebAuthnError.malformed('credentialId required');

    if (typeof this.storage.removeCredential !== 'function') {
      throw WebAuthnError.malformed('Storage adapter does not implement removeCredential()');
    }

    const idBuf = Core.base64url.decode(credentialId);
    const removed = await this.storage.removeCredential(username, idBuf);
    if (!removed) throw WebAuthnError.unknownCredential();

    return { removed: true, username, credentialId };
  }

  async renameCredential({ username, credentialId, name } = {}) {
    if (!username) throw WebAuthnError.malformed('username required');
    if (!credentialId) throw WebAuthnError.malformed('credentialId required');
    if (!name) throw WebAuthnError.malformed('name required');

    if (typeof this.storage.renameCredential !== 'function') {
      throw WebAuthnError.malformed('Storage adapter does not implement renameCredential()');
    }

    const idBuf = Core.base64url.decode(credentialId);
    const renamed = await this.storage.renameCredential(username, idBuf, name);
    if (!renamed) throw WebAuthnError.unknownCredential();

    return { renamed: true, username, credentialId, name };
  }

  _detectAlgorithm(publicKeyDer) {
    try {
      const key = crypto.createPublicKey({ key: publicKeyDer, format: 'der', type: 'spki' });
      if (key.asymmetricKeyType === 'ed25519') return 'EdDSA';
      if (key.asymmetricKeyType === 'rsa') return 'RS256';
      if (key.asymmetricKeyType === 'ec') {
        const curve = key.asymmetricKeyDetails?.namedCurve;
        if (curve === 'secp384r1') return 'ES384';
        return 'ES256';
      }
    } catch {}
    return 'unknown';
  }
}

module.exports = { WebAuthn };
