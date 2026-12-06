const crypto = require('crypto');
const { Core } = require('./core/Core');
const { WebAuthnError } = require('./errors/WebAuthnError');

class ChallengeManager {
  constructor({ storage, timeout = 60000 }) {
    if (!storage) throw new Error('storage required');
    this.storage = storage;
    this.timeout = timeout;
  }

  async issue({ username, type }) {
    const challenge = Core.randomChallenge();
    const key = crypto.randomBytes(16).toString('hex');
    await this.storage.saveChallenge(key, {
      challenge, username, type,
      expiresAt: Date.now() + this.timeout,
    });
    return { key, challenge };
  }

  async consume(key, expectedType) {
    const data = await this.storage.consumeChallenge(key);
    if (!data) throw WebAuthnError.challengeExpired();
    if (data.type !== expectedType) throw WebAuthnError.malformed('Wrong challenge type');
    return data;
  }
}

module.exports = { ChallengeManager };
