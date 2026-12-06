const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ChallengeManager } = require('../../src/ChallengeManager');
const { MemoryStorage } = require('../../src/storage/MemoryStorage');

test('issue stores challenge and returns key', async () => {
  const storage = new MemoryStorage();
  const cm = new ChallengeManager({ storage });
  const { key, challenge } = await cm.issue({ username: 'Liora Addo', type: 'register' });
  assert.ok(key);
  assert.ok(challenge);
  const consumed = await storage.consumeChallenge(key);
  assert.equal(consumed.challenge, challenge);
  assert.equal(consumed.username, 'Liora Addo');
  assert.equal(consumed.type, 'register');
});

test('consume returns stored data', async () => {
  const storage = new MemoryStorage();
  const cm = new ChallengeManager({ storage });
  const { key } = await cm.issue({ username: 'a', type: 'login' });
  const data = await cm.consume(key, 'login');
  assert.equal(data.type, 'login');
});

test('consume throws for unknown key', async () => {
  const cm = new ChallengeManager({ storage: new MemoryStorage() });
  await assert.rejects(() => cm.consume('nope', 'register'), /Challenge missing or expired/);
});

test('consume throws for mismatched type', async () => {
  const storage = new MemoryStorage();
  const cm = new ChallengeManager({ storage });
  const { key } = await cm.issue({ username: 'a', type: 'register' });
  await assert.rejects(() => cm.consume(key, 'login'), /Wrong challenge type/);
});

test('consume throws when expired', async () => {
  const storage = new MemoryStorage();
  const cm = new ChallengeManager({ storage, timeout: 1 });
  const { key } = await cm.issue({ username: 'a', type: 'register' });
  await new Promise((r) => setTimeout(r, 20));
  await assert.rejects(() => cm.consume(key, 'register'), /Challenge missing or expired/);
});

test('constructor rejects missing storage', () => {
  assert.throws(() => new ChallengeManager({}), /storage required/);
});
