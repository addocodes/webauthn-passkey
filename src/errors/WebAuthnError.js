class WebAuthnError extends Error {
  constructor(code, message, statusCode = 400) {
    super(message);
    this.name = 'WebAuthnError';
    this.code = code;
    this.statusCode = statusCode;
  }

  static challengeMismatch() { return new WebAuthnError('CHALLENGE_MISMATCH', 'Challenge mismatch'); }
  static originMismatch()    { return new WebAuthnError('ORIGIN_MISMATCH', 'Origin mismatch'); }
  static rpIdMismatch()      { return new WebAuthnError('RPID_MISMATCH', 'RP ID hash mismatch'); }
  static invalidSignature()  { return new WebAuthnError('INVALID_SIGNATURE', 'Invalid signature'); }
  static unknownCredential() { return new WebAuthnError('UNKNOWN_CREDENTIAL', 'Credential not found'); }
  static userNotFound()      { return new WebAuthnError('USER_NOT_FOUND', 'User not found', 404); }
  static challengeExpired()  { return new WebAuthnError('CHALLENGE_EXPIRED', 'Challenge missing or expired'); }
  static counterRegression() { return new WebAuthnError('COUNTER_REGRESSION', 'Counter regression detected'); }
  static malformed(msg)      { return new WebAuthnError('MALFORMED', msg || 'Malformed response'); }
  static unsupportedAlgorithm(msg) {
    return new WebAuthnError('UNSUPPORTED_ALGORITHM', msg || 'Unsupported algorithm');
  }

  // New error codes
  static userVerificationRequired() {
    return new WebAuthnError('USER_VERIFICATION_REQUIRED', 'User verification is required but was not performed');
  }
  static challengeBindingMismatch() {
    return new WebAuthnError('CHALLENGE_BINDING_MISMATCH', 'Challenge binding (session/cookie) mismatch');
  }
  static challengeAlreadyConsumed() {
    return new WebAuthnError('CHALLENGE_ALREADY_CONSUMED', 'Challenge was already consumed');
  }
  static rateLimited(retryAfterMs) {
    const err = new WebAuthnError('RATE_LIMITED', 'Too many requests', 429);
    err.retryAfter = Math.ceil((retryAfterMs || 0) / 1000);
    return err;
  }
  static attestationFailed(reason) {
    return new WebAuthnError('ATTESTATION_FAILED', reason || 'Attestation verification failed');
  }
  static attestationNotSupported(fmt) {
    return new WebAuthnError('ATTESTATION_NOT_SUPPORTED', `Attestation format not supported: ${fmt}`);
  }
  static aaguidNotAllowed(aaguid) {
    return new WebAuthnError('AAGUID_NOT_ALLOWED', `Authenticator (AAGUID ${aaguid}) is not allowed`);
  }
  static malformedRequest(msg) {
    return new WebAuthnError('MALFORMED_REQUEST', msg || 'Malformed request');
  }
}

module.exports = { WebAuthnError };
