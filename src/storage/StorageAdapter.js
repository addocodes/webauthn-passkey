class StorageAdapter {
  async getUserByUsername(/* username */)  { throw new Error('not implemented'); }
  async saveUser(/* { id, username } */)   { throw new Error('not implemented'); }
  async saveCredential(/* payload */)      { throw new Error('not implemented'); }
  async updateCredentialCounter(/* ... */) { throw new Error('not implemented'); }
  async saveChallenge(/* key, data */)     { throw new Error('not implemented'); }
  async consumeChallenge(/* key */)        { throw new Error('not implemented'); }
  async listCredentials(/* username */)    { return null; }
  async removeCredential(/* username, credentialId */) { return null; }
}

module.exports = { StorageAdapter };
