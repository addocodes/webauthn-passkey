const { WebAuthnError } = require('../errors/WebAuthnError');

/**
 * User verification (UV) requirement enforcement.
 *
 *   discouraged — do not require UV (default for kiosk mode)
 *   preferred   — ask the authenticator to verify but accept either
 *   required    — reject if the UV flag is not set
 *
 * The UV flag is bit 2 (0x04) of authenticatorData.flags.
 */
class UserVerifier {
  constructor(requirement = 'preferred') {
    if (!['discouraged', 'preferred', 'required'].includes(requirement)) {
      throw new Error(`Unknown userVerification: ${requirement}`);
    }
    this.requirement = requirement;
  }
  check(authData) {
    if (this.requirement === 'required' && !authData.userVerified) {
      throw WebAuthnError.userVerificationRequired();
    }

    if (this.requirement === 'preferred' && !authData.userVerified) {
      return {
        ok: true,
        warn: 'userVerification was "preferred" but the authenticator returned UP only (no UV)',
      };
    }

    return { ok: true };
  }
}

module.exports = { UserVerifier };
