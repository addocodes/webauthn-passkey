const { WebAuthnError } = require('../errors/WebAuthnError');
class CounterPolicy {
  constructor(mode = 'relaxed') {
    if (!['relaxed', 'strict', 'reject-zero'].includes(mode)) {
      throw new Error(`Unknown counterPolicy: ${mode}`);
    }
    this.mode = mode;
  }
  check(storedCounter, newCounter) {
    if (this.mode === 'reject-zero' && newCounter === 0) {
      throw WebAuthnError.counterRegression();
    }

    if (storedCounter > 0 && newCounter > 0 && newCounter <= storedCounter) {
      throw WebAuthnError.counterRegression();
    }

    if (this.mode === 'strict' && storedCounter === 0 && newCounter === 0) {
      return {
        ok: true,
        warn: 'Authenticator returned signCount 0 — cloned-authenticator detection unavailable',
      };
    }

    return { ok: true };
  }
}

module.exports = { CounterPolicy };
