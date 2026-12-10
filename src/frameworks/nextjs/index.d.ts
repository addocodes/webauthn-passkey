'use client';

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

export interface UsePasskeyResult {
  client: WebAuthnClient;
  register: (username: string, displayName?: string) => Promise<{ verified: true; username: string }>;
  login: (username: string) => Promise<{ verified: true; username: string }>;
  loading: boolean;
  error: string | null;
}

export function usePasskey(opts: UsePasskeyOptions): UsePasskeyResult;

export interface UseConditionalMediationResult {
  ref: (el: HTMLInputElement | null) => void;
  supported: boolean;
  listening: boolean;
  stop: (() => void) | null;
}

export function useConditionalMediation(opts: {
  client: WebAuthnClient;
  onCredential?: Function;
  onError?: Function;
}): UseConditionalMediationResult;

export { WebAuthnClient, ConditionalMediation, Capabilities };
