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

const { CounterPolicy } = require('./security/CounterPolicy');
const { UserVerifier } = require('./security/UserVerifier');
const { ChallengeBinder } = require('./security/ChallengeBinder');
const { RateLimiter } = require('./security/RateLimiter');

const { AttestationVerifier } = require('./attestation/AttestationVerifier');
const { TrustStore } = require('./attestation/TrustStore');
const { EmailRecovery } = require('./recovery/EmailRecovery');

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

  // Security
  CounterPolicy,
  UserVerifier,
  ChallengeBinder,
  RateLimiter,

  // Attestation
  AttestationVerifier,
  TrustStore,

  // Recovery
  EmailRecovery,
};
