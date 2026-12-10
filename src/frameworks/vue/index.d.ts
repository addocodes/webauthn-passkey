import type { Ref, ShallowRef } from 'vue';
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
  client: ShallowRef<WebAuthnClient>;
  register: (username: string, displayName?: string) => Promise<{ verified: true; username: string }>;
  login: (username: string) => Promise<{ verified: true; username: string }>;
  loading: Ref<boolean>;
  error: Ref<string | null>;
}

export function usePasskey(opts: UsePasskeyOptions): UsePasskeyResult;

export interface UseConditionalMediationOptions {
  client: WebAuthnClient;
  onCredential?: (result: { verified: true; username: string }, raw: PublicKeyCredential) => void;
  onError?: (err: Error) => void;
}

export interface UseConditionalMediationResult {
  inputRef: Ref<HTMLInputElement | null>;
  supported: Ref<boolean>;
  listening: Ref<boolean>;
}

export function useConditionalMediation(opts: UseConditionalMediationOptions): UseConditionalMediationResult;

export { WebAuthnClient, ConditionalMediation, Capabilities };
