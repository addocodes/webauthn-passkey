import type { Readable, Writable } from 'svelte/store';
import type { WebAuthnClient } from '../../frontend/WebAuthnClient';
import type { ConditionalMediation } from '../../frontend/ConditionalMediation';
import type { Capabilities } from '../../frontend/Capabilities';

export interface UsePasskeyOptions {
  endpoints: {
    registerOptions: (username: string, displayName?: string) => string;
    registerVerify: () => string;
    loginOptions: (username: string) => string;
    loginVerify: () => string;
  };
  transport?: (url: string, init?: RequestInit) => Promise<any>;
}

export interface PasskeyStore {
  client: WebAuthnClient;
  register: (username: string, displayName?: string) => Promise<{ verified: true; username: string }>;
  login: (username: string) => Promise<{ verified: true; username: string }>;
  logout: () => void;
  loading: Writable<boolean>;
  error: Writable<string | null>;
  user: Writable<string | null>;
  authenticated: Readable<boolean>;
}

export function passkeyStore(opts: UsePasskeyOptions): PasskeyStore;

export function conditionalMediation(
  node: HTMLInputElement,
  opts: { client: WebAuthnClient; onCredential?: Function; onError?: Function }
): { update(o: any): void; destroy(): void };

export { WebAuthnClient, ConditionalMediation, Capabilities };
