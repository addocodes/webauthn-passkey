const crypto = require('crypto');
const { StorageAdapter } = require('./StorageAdapter');

class MemoryStorage extends StorageAdapter {
  constructor() {
    super();
    this.users = new Map();
    this.challenges = new Map();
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

  async saveCredential({ username, credentialId, publicKey, counter }) {
    let user = this.users.get(username);
    if (!user) {
      user = { id: crypto.randomBytes(16), username, credentials: [] };
      this.users.set(username, user);
    }
    user.credentials.push({ id: credentialId, publicKey, counter });
    return user;
  }

  async updateCredentialCounter(username, credentialId, counter) {
    const user = this.users.get(username);
    if (!user) return;
    const cred = user.credentials.find((c) => c.id.equals(credentialId));
    if (cred) cred.counter = counter;
  }

  async saveChallenge(key, data) {
    this.challenges.set(key, data);
  }

  async consumeChallenge(key) {
    const data = this.challenges.get(key);
    this.challenges.delete(key);
    if (!data || data.expiresAt < Date.now()) return null;
    return data;
  }
}

module.exports = { MemoryStorage };
