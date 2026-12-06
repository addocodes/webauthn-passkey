const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');

test('getUserByUsername returns null for unknown', async () => {
  const s = new MemoryStorage();
  assert.equal(await s.getUserByUsername('nobody'), null);
});

test('saveUser creates user shell', async () => {
  const s = new MemoryStorage();
  const id = crypto.randomBytes(16);
  const user = await s.saveUser({ id, username: 'alice' });
  assert.deepEqual(user.id, id);
  assert.equal(user.username, 'alice');
  assert.deepEqual(user.credentials, []);
});

test('saveUser is idempotent for existing user', async () => {
  const s = new MemoryStorage();
  const id1 = crypto.randomBytes(16);
  const id2 = crypto.randomBytes(16);
  const first = await s.saveUser({ id: id1, username: 'alice' });
  const second = await s.saveUser({ id: id2, username: 'alice' });
  assert.deepEqual(second.id, first.id);
  assert.deepEqual(second.id, id1);
});

test('saveCredential creates user and stores credential', async () => {
  const s = new MemoryStorage();
  const credentialId = crypto.randomBytes(16);
  await s.saveCredential({
    username: 'alice',
    credentialId,
    publicKey: Buffer.from('pub'),
    counter: 0,
  });
  const user = await s.getUserByUsername('alice');
  assert.equal(user.username, 'alice');
  assert.equal(user.credentials.length, 1);
  assert.deepEqual(user.credentials[0].id, credentialId);
});

test('saveCredential appends for existing user', async () => {
  const s = new MemoryStorage();
  await s.saveCredential({ username: 'a', credentialId: crypto.randomBytes(8), publicKey: Buffer.from('p1'), counter: 0 });
  await s.saveCredential({ username: 'a', credentialId: crypto.randomBytes(8), publicKey: Buffer.from('p2'), counter: 0 });
  const u = await s.getUserByUsername('a');
  assert.equal(u.credentials.length, 2);
});

test('saveCredential preserves user.id from saveUser', async () => {
  const s = new MemoryStorage();
  const userId = crypto.randomBytes(16);
  await s.saveUser({ id: userId, username: 'alice' });
  await s.saveCredential({
    username: 'alice',
    credentialId: crypto.randomBytes(16),
    publicKey: Buffer.from('p'),
    counter: 0,
  });
  const u = await s.getUserByUsername('alice');
  assert.deepEqual(u.id, userId);
});

test('updateCredentialCounter updates matching credential', async () => {
  const s = new MemoryStorage();
  const id = crypto.randomBytes(8);
  await s.saveCredential({ username: 'a', credentialId: id, publicKey: Buffer.from('p'), counter: 0 });
  await s.updateCredentialCounter('a', id, 5);
  const u = await s.getUserByUsername('a');
  assert.equal(u.credentials[0].counter, 5);
});

test('updateCredentialCounter is a no-op for unknown user', async () => {
  const s = new MemoryStorage();
  await assert.doesNotReject(() => s.updateCredentialCounter('nobody', Buffer.alloc(4), 1));
});

test('saveChallenge + consumeChallenge round-trip', async () => {
  const s = new MemoryStorage();
  await s.saveChallenge('k1', { challenge: 'c1', expiresAt: Date.now() + 10000 });
  const v = await s.consumeChallenge('k1');
  assert.equal(v.challenge, 'c1');
});

test('consumeChallenge deletes the record', async () => {
  const s = new MemoryStorage();
  await s.saveChallenge('k1', { challenge: 'c1', expiresAt: Date.now() + 10000 });
  await s.consumeChallenge('k1');
  assert.equal(await s.consumeChallenge('k1'), null);
});

test('consumeChallenge returns null when expired', async () => {
  const s = new MemoryStorage();
  await s.saveChallenge('k1', { challenge: 'c1', expiresAt: Date.now() - 1 });
  assert.equal(await s.consumeChallenge('k1'), null);
});

test('consumeChallenge returns null for missing key', async () => {
  const s = new MemoryStorage();
  assert.equal(await s.consumeChallenge('missing'), null);
});
