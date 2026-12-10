const { WebAuthnError } = require('../errors/WebAuthnError');

/**
 * Simple in-memory rate limiter. Pluggable for Redis etc.
 *
 * Each endpoint can be configured separately. The `keyBy` option controls
 * how keys are formed:
 *   ip              — client IP
 *   username        — provided username
 *   ip+username     — combined (best for login)
 *   custom          — callable returning a string
 */
class RateLimiter {
  constructor(config = {}, { store } = {}) {
    this.config = config;
    this.store = store || new RateLimiter.MemoryStore();
  }

  async check(endpoint, ctx = {}) {
    const cfg = this.config[endpoint];
    if (!cfg) return;

    const key = this._buildKey(endpoint, cfg, ctx);
    if (!key) return;

    const result = await this.store.hit(key, cfg.windowMs || 60000, cfg.max || 20);
    if (!result.ok) {
      throw WebAuthnError.rateLimited(result.retryAfterMs);
    }
  }

  _buildKey(endpoint, cfg, ctx) {
    const strategy = cfg.keyBy || 'ip';

    if (typeof strategy === 'function') {
      return strategy(ctx);
    }

    if (strategy === 'ip') return `${endpoint}:ip:${ctx.ip || 'unknown'}`;
    if (strategy === 'username') return `${endpoint}:user:${ctx.username || 'anon'}`;
    if (strategy === 'ip+username') {
      return `${endpoint}:ip+user:${ctx.ip || 'unknown'}:${ctx.username || 'anon'}`;
    }
    return `${endpoint}:ip:${ctx.ip || 'unknown'}`;
  }

  static MemoryStore = class MemoryStore {
    constructor() {
      this.buckets = new Map();
    }

    async hit(key, windowMs, max) {
      const now = Date.now();
      let bucket = this.buckets.get(key);

      if (!bucket || now > bucket.resetAt) {
        bucket = { count: 0, resetAt: now + windowMs };
        this.buckets.set(key, bucket);
      }

      bucket.count++;

      if (bucket.count > max) {
        return { ok: false, retryAfterMs: bucket.resetAt - now };
      }
      return { ok: true };
    }

    /** For tests */
    reset() {
      this.buckets.clear();
    }
  };
}

module.exports = { RateLimiter };
