import type { WebAuthnClient } from './WebAuthnClient';

export interface ConditionalMediationListenOptions {
  input: HTMLInputElement;
  onCredential: (result: { verified: true; username: string }, raw: PublicKeyCredential) => void;
  onError?: (err: Error) => void;
}

export class ConditionalMediation {
  constructor(client: WebAuthnClient, opts?: { endpoints?: any; transport?: Function });
  listen(opts: ConditionalMediationListenOptions): Promise<() => void>;
  stop(): void;
}
