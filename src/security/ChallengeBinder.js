const crypto = require('crypto');
const { Base64Url } = require('../core/Base64Url');
const { WebAuthnError } = require('../errors/WebAuthnError');

/**
 * Binds a challenge to a session or cookie so that a `challengeKey` leaked
 * from another tab/session cannot be used to verify.
 *
 * Strategies:
 *   none    — no binding (current behaviour; challengeKey alone is enough)
 *   cookie  — issue an httpOnly cookie with `sha256(challengeKey)`; verify
 *             requires both the challengeKey and the matching cookie
 *   session — store the hash in the session; verify requires the session
 *   both    — both cookie AND session must match
 */
class ChallengeBinder {
  constructor({ mode = 'none', cookieName = 'wa_challenge', cookieOptions = {} } = {}) {
    if (!['none', 'cookie', 'session', 'both'].includes(mode)) {
      throw new Error(`Unknown challengeBinding: ${mode}`);
    }
    this.mode = mode;
    this.cookieName = cookieName;
    this.cookieOptions = {
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: 60,
      ...cookieOptions,
    };
  }

  /** Hash the challengeKey so we never store it in plaintext in cookies. */
  hash(challengeKey) {
    return crypto
      .createHash('sha256')
      .update(challengeKey)
      .digest('hex')
      .slice(0, 32);
  }

  /**
   * Called when the challenge is issued. Returns the value that should be
   * stored in the cookie (or session).
   */
  issue(challengeKey) {
    return this.hash(challengeKey);
  }

  /**
   * Called when the challenge is consumed. The adapter passes whatever the
   * framework gave us (cookies, session, etc.).
   */
  verify({ challengeKey, cookies = {}, session = null }) {
    if (this.mode === 'none') return;

    const expected = this.hash(challengeKey);

    const cookieValue =
      this._readCookie(cookies, this.cookieName);

    const sessionValue =
      session && typeof session === 'object' ? session[this.cookieName] : null;

    if (this.mode === 'cookie') {
      if (cookieValue !== expected) throw WebAuthnError.challengeBindingMismatch();
      return;
    }

    if (this.mode === 'session') {
      if (sessionValue !== expected) throw WebAuthnError.challengeBindingMismatch();
      return;
    }

    if (this.mode === 'both') {
      if (cookieValue !== expected || sessionValue !== expected) {
        throw WebAuthnError.challengeBindingMismatch();
      }
    }
  }

  _readCookie(cookies, name) {
    if (!cookies) return null;
    if (typeof cookies === 'string') {
      const m = cookies.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
      return m ? decodeURIComponent(m[1]) : null;
    }
    if (typeof cookies === 'object') {
      return cookies[name] || null;
    }
    return null;
  }
}

module.exports = { ChallengeBinder };
