import { expectType, expectAssignable, expectError } from 'tsd';
import {
  WebAuthn,
  MemoryStorage,
  WebAuthnError,
  Core,
} from '../../src/index';

import type {
  RegistrationOptions,
  AuthenticationOptions,
  CredentialSummary,
} from '../../src/index';

// -------- Constructor --------

const wa = new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new MemoryStorage(),
});
expectType<WebAuthn>(wa);
expectAssignable<WebAuthn>(wa);

// -------- Optional security options --------

expectAssignable<WebAuthn>(new WebAuthn({
  rpName: 'Liora Addo',
  rpId: 'example.com',
  origin: 'https://example.com',
  storage: new MemoryStorage(),
  userVerification: 'required',
  counterPolicy: 'strict',
  challengeBinding: 'cookie',
  attestation: 'direct',
}));

// -------- Invalid usage should fail --------

expectError(new WebAuthn({}));
expectError(new WebAuthn({ rpName: 'x' }));        // missing rpId
expectError(new WebAuthn({ rpName: 'x', rpId: 'y' }));  // missing origin

// -------- Methods return Promises --------

expectType<Promise<RegistrationOptions & { challengeBinding: string | null }>>(
  wa.generateRegistrationOptions({ username: 'liora' })
);
expectType<Promise<{ verified: true; username: string }>>(
  wa.verifyRegistration({ challengeKey: 'k', response: {} as any, username: 'liora' })
);
expectType<Promise<AuthenticationOptions & { challengeBinding: string | null }>>(
  wa.generateLoginOptions({ username: 'liora' })
);
expectType<Promise<{ verified: true; username: string }>>(
  wa.verifyLogin({ challengeKey: 'k', response: {} as any, username: 'liora' })
);
expectType<Promise<CredentialSummary[]>>(
  wa.listCredentials({ username: 'liora' })
);
expectType<Promise<{ removed: true; username: string; credentialId: string }>>(
  wa.removeCredential({ username: 'liora', credentialId: 'abc' })
);
expectType<Promise<{ renamed: true; username: string; credentialId: string; name: string }>>(
  wa.renameCredential({ username: 'liora', credentialId: 'abc', name: 'MacBook' })
);

// -------- Core static façade --------

expectType<string>(Core.randomChallenge());
expectType<Buffer>(Core.sha256(Buffer.from('hello')));
expectType<boolean>(
  Core.verifySignature(Buffer.alloc(0), Buffer.alloc(0), Buffer.alloc(0))
);

// -------- WebAuthnError --------

const err = WebAuthnError.malformed('test');
expectType<'MALFORMED'>(err.code as 'MALFORMED');
expectType<number>(err.statusCode);
expectAssignable<Error>(err);
