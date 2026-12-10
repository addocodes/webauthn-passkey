const crypto = require('crypto');
const { StorageAdapter } = require('./StorageAdapter');

class MemoryStorage extends StorageAdapter {
  constructor() {
    super();
    this.users = new Map();
    this.challenges = new Map();
    this._lock = Promise.resolve();   // serializes challenge consumption
  }

  async getUserByUsername(username) {
    return this.users.get(username) || null;
  }

  async saveUser({ id, username }) {
    const existing = this.users.get(username);
    if (existing) return existing;
    const user = { id, username, credentials: [] };
    this.users.set(username, user);
    return user;
  }

  async saveCredential({
    username, credentialId, publicKey, counter,
    createdAt, deviceName, backupEligible, backupState, aaguid,
  }) {
    let user = this.users.get(username);
    if (!user) {
      user = { id: crypto.randomBytes(16), username, credentials: [] };
      this.users.set(username, user);
    }
    user.credentials.push({
      id: credentialId,
      publicKey,
      counter,
      createdAt: createdAt || new Date(),
      deviceName: deviceName || null,
      lastUsedAt: null,
      backupEligible: !!backupEligible,
      backupState: !!backupState,
      aaguid: aaguid || null,
    });
    return user;
  }

  async updateCredentialCounter(username, credentialId, counter) {
    const user = this.users.get(username);
    if (!user) return;
    const cred = user.credentials.find((c) => c.id.equals(credentialId));
    if (cred) {
      cred.counter = counter;
      cred.lastUsedAt = new Date();
    }
  }

  async saveChallenge(key, data) {
    this.challenges.set(key, data);
  }

  async consumeChallenge(key) {
    // Serialize consumption so two concurrent calls can't both win.
    const run = this._lock.then(() => {
      const data = this.challenges.get(key);
      this.challenges.delete(key);
      if (!data || data.expiresAt < Date.now()) return null;
      return data;
    });
    // Ensure the lock doesn't stay rejected
    this._lock = run.catch(() => {});
    return run;
  }

  async listCredentials(username) {
    const user = this.users.get(username);
    if (!user) return null;
    return user.credentials.map((c) => ({
      id: require('../core/Base64Url').Base64Url.encode(c.id),
      createdAt: c.createdAt,
      lastUsedAt: c.lastUsedAt,
      deviceName: c.deviceName,
      backupEligible: c.backupEligible,
      backupState: c.backupState,
      aaguid: c.aaguid,
    }));
  }

  async removeCredential(username, credentialId) {
    const user = this.users.get(username);
    if (!user) return false;
    const before = user.credentials.length;
    user.credentials = user.credentials.filter((c) => !c.id.equals(credentialId));
    return user.credentials.length < before;
  }
}

module.exports = { MemoryStorage };
