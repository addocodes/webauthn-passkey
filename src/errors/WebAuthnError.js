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
}

module.exports = { WebAuthnError };
