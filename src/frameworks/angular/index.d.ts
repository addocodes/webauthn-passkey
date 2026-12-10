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

export class PasskeyService {
  constructor(opts: UsePasskeyOptions);
  client: WebAuthnClient;
  loading: boolean;
  error: string | null;
  register(username: string, displayName?: string): Promise<{ verified: true; username: string }>;
  login(username: string): Promise<{ verified: true; username: string }>;
  detectCapabilities(): Promise<Capabilities>;
  createConditionalMediator(): ConditionalMediation;
}

export function createPasskeyModule(NgModule: any, CommonModule: any): any;

export { WebAuthnClient, ConditionalMediation, Capabilities };
