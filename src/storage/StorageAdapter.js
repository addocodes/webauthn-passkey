class StorageAdapter {
  async getUserByUsername(/* username */) {
    throw new Error('not implemented');
  }
  async saveUser(/* { id, username } */) {
    throw new Error('not implemented');
  }
  async saveCredential(/* payload */) {
    throw new Error('not implemented');
  }
  async updateCredentialCounter(/* username, credentialId, counter */) {
    throw new Error('not implemented');
  }
  async saveChallenge(/* key, data */) {
    throw new Error('not implemented');
  }
  async consumeChallenge(/* key */) {
    throw new Error('not implemented');
  }
}

module.exports = { StorageAdapter };
