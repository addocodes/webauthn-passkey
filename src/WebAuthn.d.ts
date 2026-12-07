export class WebAuthnError extends Error {
  constructor(code: string, message: string, statusCode?: number);
  name: 'WebAuthnError';
  code: string;
  statusCode: number;

  static challengeMismatch(): WebAuthnError;
  static originMismatch(): WebAuthnError;
  static rpIdMismatch(): WebAuthnError;
  static invalidSignature(): WebAuthnError;
  static unknownCredential(): WebAuthnError;
  static userNotFound(): WebAuthnError;
  static challengeExpired(): WebAuthnError;
  static counterRegression(): WebAuthnError;
  static malformed(msg?: string): WebAuthnError;
  static unsupportedAlgorithm(msg?: string): WebAuthnError;
}
