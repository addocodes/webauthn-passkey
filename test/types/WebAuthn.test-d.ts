import { expectType, expectAssignable, expectError } from 'tsd';
import {
  WebAuthn,
  MemoryStorage,
  WebAuthnError,
  CounterPolicy,
  UserVerifier,
  ChallengeBinder,
  RateLimiter,
  AttestationVerifier,
  TrustStore,
  EmailRecovery,
} from '../../src/index';

import type {
  RegistrationOptions,
  AuthenticationOptions,
  StoredUser,
  StoredCredential,
  CredentialSummary,
  CounterPolicyMode,
  UserVerificationRequirement,
  ChallengeBindingMode,
} from '../../src/index';

// -------- Constructor --------

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new MemoryStorage(),
});
expectType<WebAuthn>(wa);

expectAssignable<WebAuthn>(new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: ['http://localhost:3000', 'https://example.com'],
  storage: new MemoryStorage(),
  userVerification: 'required',
  counterPolicy: 'strict',
  challengeBinding: 'cookie',
  hooks: {
    onLoginSuccess: async (ctx) => { console.log(ctx.username); },
    onLoginFailure: async (ctx) => { console.error(ctx.error); },
  },
  rateLimits: {
    loginVerify: { windowMs: 60000, max: 5, keyBy: 'ip+username' },
  },
}));

// -------- Async WebAuthn methods --------

async function checkAsyncMethods() {
  // -------- Registration options --------

  const regOpts = await wa.generateRegistrationOptions({
    username: 'liora',
    displayName: 'Liora Addo',
  });
  expectType<string>(regOpts.challengeKey);
  expectAssignable<string | null>(regOpts.challengeBinding);
  expectType<RegistrationOptions['publicKey']>(regOpts.publicKey);

  // -------- Login options --------

  const loginOpts = await wa.generateLoginOptions({ username: 'liora' });
  expectType<string>(loginOpts.challengeKey);
  expectType<AuthenticationOptions['publicKey']>(loginOpts.publicKey);

  // -------- Credential management --------

  const creds = await wa.listCredentials({ username: 'liora' });
  expectType<CredentialSummary[]>(creds);

  const removed = await wa.removeCredential({ username: 'liora', credentialId: 'abc' });
  expectType<{ removed: true; username: string; credentialId: string }>(removed);
}
void checkAsyncMethods;

// -------- Errors --------

const err = WebAuthnError.userVerificationRequired();
expectType<'USER_VERIFICATION_REQUIRED'>(err.code as 'USER_VERIFICATION_REQUIRED');

// -------- Static classes --------

const cp = new CounterPolicy('strict');
expectType<CounterPolicyMode>(cp.mode);

const uv = new UserVerifier('required');
expectType<UserVerificationRequirement>(uv.requirement);

const cb = new ChallengeBinder({ mode: 'cookie' });
expectType<ChallengeBindingMode>(cb.mode);

const rl = new RateLimiter({});
expectType<Promise<void>>(rl.check('loginVerify', { ip: '1.2.3.4' }));

// -------- Invalid usage should fail --------

expectError(new WebAuthn({}));
expectError(new WebAuthn({ rpName: 'x' }));   // missing rpId
expectError(new CounterPolicy('bogus'));
expectError(new UserVerifier('maybe'));

// -------- Storage types --------

const user: StoredUser = {
  id: Buffer.from('x'),
  username: 'liora',
  credentials: [],
};
expectType<StoredUser>(user);

const cred: StoredCredential = {
  id: Buffer.from('x'),
  publicKey: Buffer.from('y'),
  counter: 0,
};
expectType<StoredCredential>(cred);
