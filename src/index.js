const { WebAuthn } = require('./WebAuthn');
const { Core } = require('./core/Core');
const { ChallengeManager } = require('./ChallengeManager');
const { StorageAdapter } = require('./storage/StorageAdapter');
const { MemoryStorage } = require('./storage/MemoryStorage');
const { WebAuthnError } = require('./errors/WebAuthnError');
const { Adapter } = require('./adapters/Adapter');
const { ExpressAdapter } = require('./adapters/ExpressAdapter');
const { FastifyAdapter } = require('./adapters/FastifyAdapter');
const { KoaAdapter } = require('./adapters/KoaAdapter');
const { HonoAdapter } = require('./adapters/HonoAdapter');
const { NodeAdapter } = require('./adapters/NodeAdapter');

module.exports = {
  WebAuthn,
  Core,
  ChallengeManager,
  StorageAdapter,
  MemoryStorage,
  WebAuthnError,
  Adapter,
  ExpressAdapter,
  FastifyAdapter,
  KoaAdapter,
  HonoAdapter,
  NodeAdapter,
};
