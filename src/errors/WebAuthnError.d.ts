export class WebAuthnError extends Error {
  constructor(code: string, message: string, statusCode?: number);
  name: 'WebAuthnError';
  code: string;
  statusCode: number;
  retryAfter?: number;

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
  static userVerificationRequired(): WebAuthnError;
  static challengeBindingMismatch(): WebAuthnError;
  static challengeAlreadyConsumed(): WebAuthnError;
  static rateLimited(retryAfterMs?: number): WebAuthnError;
  static attestationFailed(reason?: string): WebAuthnError;
  static attestationNotSupported(fmt?: string): WebAuthnError;
  static aaguidNotAllowed(aaguid?: string): WebAuthnError;
  static malformedRequest(msg?: string): WebAuthnError;
}
