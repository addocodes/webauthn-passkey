export { WebAuthn } from './WebAuthn';
export { Core } from './core/Core';
export { ChallengeManager } from './ChallengeManager';
export { StorageAdapter } from './storage/StorageAdapter';
export { MemoryStorage } from './storage/MemoryStorage';
export { WebAuthnError } from './errors/WebAuthnError';
export { Adapter } from './adapters/Adapter';
export { ExpressAdapter } from './adapters/ExpressAdapter';
export { FastifyAdapter } from './adapters/FastifyAdapter';
export { KoaAdapter } from './adapters/KoaAdapter';
export { HonoAdapter } from './adapters/HonoAdapter';
export { NodeAdapter } from './adapters/NodeAdapter';
export { CounterPolicy } from './security/CounterPolicy';
export { UserVerifier } from './security/UserVerifier';
export { ChallengeBinder } from './security/ChallengeBinder';
export { RateLimiter } from './security/RateLimiter';
export { AttestationVerifier } from './attestation/AttestationVerifier';
export { TrustStore } from './attestation/TrustStore';
export { EmailRecovery } from './recovery/EmailRecovery';

export type { Hooks, HookContext } from './hooks/HookRunner';
export type { UserVerificationRequirement } from './security/UserVerifier';
export type { CounterPolicyMode } from './security/CounterPolicy';
export type { ChallengeBindingMode } from './security/ChallengeBinder';
export type { RateLimitConfig, RateLimiterStore } from './security/RateLimiter';
export type { AttestationMode } from './attestation/AttestationVerifier';
export type { CredentialSummary } from './storage/StorageAdapter';

export interface StoredCredential {
  id: Buffer;
  publicKey: Buffer;
  counter: number;
  createdAt?: Date;
  lastUsedAt?: Date | null;
  deviceName?: string | null;
  backupEligible?: boolean;
  backupState?: boolean;
  aaguid?: string | null;
}

export interface StoredUser {
  id: Buffer;
  username: string;
  credentials: StoredCredential[];
}

export interface RegistrationOptions {
  challengeKey: string;
  challengeBinding: string | null;
  publicKey: {
    challenge: string;
    rp: { name: string; id: string };
    user: { id: string; name: string; displayName: string };
    pubKeyCredParams: Array<{ type: 'public-key'; alg: number }>;
    timeout: number;
    attestation: 'none' | 'indirect' | 'direct' | 'enterprise';
    excludeCredentials: Array<{ type: 'public-key'; id: string }>;
    authenticatorSelection: {
      residentKey: 'discouraged' | 'preferred' | 'required';
      userVerification: 'discouraged' | 'preferred' | 'required';
    };
  };
}

export interface AuthenticationOptions {
  challengeKey: string;
  challengeBinding: string | null;
  publicKey: {
    challenge: string;
    rpId: string;
    timeout: number;
    userVerification: 'discouraged' | 'preferred' | 'required';
    allowCredentials: Array<{ type: 'public-key'; id: string }>;
  };
}

export interface RegistrationResponse {
  id: string;
  rawId: string;
  type: string;
  response: { clientDataJSON: string; attestationObject: string };
  clientExtensionResults: Record<string, unknown>;
}

export interface AuthenticationResponse {
  id: string;
  rawId: string;
  type: string;
  response: {
    clientDataJSON: string;
    authenticatorData: string;
    signature: string;
    userHandle: string | null;
  };
  clientExtensionResults: Record<string, unknown>;
}
