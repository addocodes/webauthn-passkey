/**
 * Runs user-provided lifecycle hooks. Each hook receives a `ctx` object and
 * may be async. Errors thrown from hooks are swallowed (hooks must not break
 * the auth flow) but are logged via `onHookError` if provided.
 */
class HookRunner {
  constructor(hooks = {}, { onHookError } = {}) {
    this.hooks = hooks;
    this.onHookError = onHookError || ((err, name) => {
      console.warn(`[webauthn-passkey] hook "${name}" threw:`, err.message);
    });
  }

  async run(name, ctx) {
    const fn = this.hooks[name];
    if (typeof fn !== 'function') return;

    const start = Date.now();
    try {
      await fn({ ...ctx, durationMs: undefined });
    } catch (err) {
      this.onHookError(err, name);
    } finally {
      // Attach duration on a fresh object for callers that want it
      // (hooks themselves see the pre-duration ctx)
    }
  }

  /** Measure-and-emit variant used internally by WebAuthn. */
  async emit(name, ctx) {
    const fn = this.hooks[name];
    if (typeof fn !== 'function') return;
    const start = Date.now();
    try {
      await fn({ ...ctx, durationMs: Date.now() - start });
    } catch (err) {
      this.onHookError(err, name);
    }
  }
}

module.exports = { HookRunner };
