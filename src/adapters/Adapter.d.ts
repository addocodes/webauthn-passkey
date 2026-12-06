import { WebAuthn } from '../WebAuthn';
import type { WebAuthnError } from '../errors/WebAuthnError';

export abstract class Adapter {
  constructor(webauthn: WebAuthn);
  webauthn: WebAuthn;

  abstract registerOptions(...args: any[]): Promise<unknown>;
  abstract registerVerify(...args: any[]): Promise<unknown>;
  abstract loginOptions(...args: any[]): Promise<unknown>;
  abstract loginVerify(...args: any[]): Promise<unknown>;

  handleError(
    err: WebAuthnError | Error,
    send: (status: number, body: { error: string; code: string }) => void
  ): void;
}
