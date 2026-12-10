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
  client: ShallowRef<WebAuthnClient | null>;
  register: (username: string, displayName?: string) => Promise<{ verified: true; username: string }>;
  login: (username: string) => Promise<{ verified: true; username: string }>;
  loading: Ref<boolean>;
  error: Ref<string | null>;
}

export function usePasskey(opts: UsePasskeyOptions): UsePasskeyResult;

export function useConditionalMediation(opts: {
  client: WebAuthnClient | ShallowRef<WebAuthnClient | null>;
  onCredential?: Function;
  onError?: Function;
}): { inputRef: Ref<HTMLInputElement | null>; supported: Ref<boolean>; listening: Ref<boolean> };

export { WebAuthnClient, ConditionalMediation, Capabilities };
