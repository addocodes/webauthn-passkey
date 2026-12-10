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

export interface UseConditionalMediationOptions {
  client: WebAuthnClient;
  onCredential?: (result: { verified: true; username: string }, raw: PublicKeyCredential) => void;
  onError?: (err: Error) => void;
}

export interface UseConditionalMediationResult {
  ref: (el: HTMLInputElement | null) => void;
  supported: boolean;
  listening: boolean;
  stop: (() => void) | null;
}

export function useConditionalMediation(opts: UseConditionalMediationOptions): UseConditionalMediationResult;

export interface PasskeyButtonProps {
  client: WebAuthnClient;
  username?: string;
  displayName?: string;
  onSuccess?: (result: { verified: true; username: string }) => void;
  onError?: (err: Error) => void;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
}

export function PasskeyButton(props: PasskeyButtonProps): JSX.Element;

export { WebAuthnClient, ConditionalMediation, Capabilities };
