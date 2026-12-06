import type { StorageAdapter } from './storage/StorageAdapter';
import type {
  RegistrationOptions,
  AuthenticationOptions,
  RegistrationResponse,
  AuthenticationResponse,
} from './index';

export interface WebAuthnOptions {
  rpName: string;
  rpId: string;
  origin: string | string[];
  storage: StorageAdapter;
  challengeTimeout?: number;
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
  }): Promise<RegistrationOptions>;

  verifyRegistration(opts: {
    challengeKey: string;
    response: RegistrationResponse;
    username?: string;
  }): Promise<{ verified: true; username: string }>;

  generateLoginOptions(opts: { username: string }): Promise<AuthenticationOptions>;

  verifyLogin(opts: {
    challengeKey: string;
    response: AuthenticationResponse;
    username?: string;
  }): Promise<{ verified: true; username: string }>;
}
