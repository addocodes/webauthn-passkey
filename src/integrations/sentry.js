/**
 * Sentry integration — wraps WebAuthn hook functions so every auth event
 * becomes a Sentry breadcrumb, and every failure becomes a structured
 * event with full context (username, origin, rpId, algorithm, AAGUID).
 *
 * @example
 * const Sentry = require('@sentry/node');
 * const { sentryHooks } = require('webauthn-passkey/integrations/sentry');
 *
 * const wa = new WebAuthn({
 *   // ...
 *   hooks: sentryHooks(Sentry),
 * });
 */
function sentryHooks(Sentry, options = {}) {
  const {
    captureSuccess = false,
    captureFailure = true,
    fingerprintPrefix = 'webauthn',
    tags = {},
  } = options;

  const addBreadcrumb = (data) => {
    if (typeof Sentry.addBreadcrumb === 'function') {
      Sentry.addBreadcrumb({
        category: 'webauthn',
        level: 'info',
        data,
      });
    }
  };

  const captureEvent = (event, err) => {
    if (typeof Sentry.captureException !== 'function') return;
    Sentry.captureException(err, { extra: event, tags: { ...tags } });
  };

  const runHook = (name, event, err) => {
    addBreadcrumb({ event: name, ...event, error: err ? err.message : undefined });

    const isFailure = name.endsWith('Failure');
    const shouldCapture = isFailure ? captureFailure : captureSuccess;
    if (shouldCapture && err) {
      captureEvent({ event: name, ...event }, err);
    }
  };

  return {
    onRegistrationAttempt: (ctx) => runHook('RegistrationAttempt', ctx),
    onRegistrationSuccess: (ctx) => runHook('RegistrationSuccess', ctx),
    onRegistrationFailure: (ctx) => runHook('RegistrationFailure', ctx, ctx.error),
    onLoginAttempt: (ctx) => runHook('LoginAttempt', ctx),
    onLoginSuccess: (ctx) => runHook('LoginSuccess', ctx),
    onLoginFailure: (ctx) => runHook('LoginFailure', ctx, ctx.error),
  };
}

module.exports = { sentryHooks };
