import type { StorageAdapter, CredentialSummary } from './storage/StorageAdapter';
import type { Hooks } from './hooks/HookRunner';
import type { UserVerificationRequirement } from './security/UserVerifier';
import type { CounterPolicyMode } from './security/CounterPolicy';
import type { ChallengeBindingMode } from './security/ChallengeBinder';
import type { RateLimitConfig, RateLimiterStore } from './security/RateLimiter';
import type { TrustStore } from './attestation/TrustStore';
import type {
  RegistrationOptions,
  AuthenticationOptions,
} from './index';

export type AttestationMode = 'none' | 'indirect' | 'direct' | 'enterprise';

export interface WebAuthnOptions {
  rpName: string;
  rpId: string;
  origin: string | string[];
  storage: StorageAdapter;
  challengeTimeout?: number;

  userVerification?: UserVerificationRequirement;
  counterPolicy?: CounterPolicyMode;
  challengeBinding?: ChallengeBindingMode;
  rateLimits?: Record<string, RateLimitConfig>;
  rateLimitStore?: RateLimiterStore;
  hooks?: Hooks;
  logger?: { info?: (...args: any[]) => void; warn?: (...args: any[]) => void; error?: (...args: any[]) => void };

  attestation?: AttestationMode;
  trustStore?: TrustStore | null;
  allowedAaguids?: string[];
  requireAttestation?: boolean;
}

export interface VerifyContext {
  challengeKey: string;
  response: any;
  username?: string;
  cookies?: string | Record<string, string>;
  session?: Record<string, any>;
  ip?: string;
}

export class WebAuthn {
  constructor(opts: WebAuthnOptions);

  rpName: string;
  rpId: string;
  origins: string[];
  storage: StorageAdapter;

  generateRegistrationOptions(opts: {
    username: string;
    displayName?: string;
    userId?: Buffer | Uint8Array;
    ip?: string;
  }): Promise<RegistrationOptions & { challengeBinding: string | null }>;

  verifyRegistration(ctx: VerifyContext): Promise<{ verified: true; username: string }>;

  generateLoginOptions(opts: { username: string; ip?: string }):
    Promise<AuthenticationOptions & { challengeBinding: string | null }>;

  verifyLogin(ctx: VerifyContext): Promise<{ verified: true; username: string }>;

  listCredentials(opts: { username: string }): Promise<CredentialSummary[]>;

  removeCredential(opts: { username: string; credentialId: string }):
    Promise<{ removed: true; username: string; credentialId: string }>;

  renameCredential(opts: { username: string; credentialId: string; name: string }):
    Promise<{ renamed: true; username: string; credentialId: string; name: string }>;
}
