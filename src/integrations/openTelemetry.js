/**
 * OpenTelemetry integration — emits spans for registration and login.
 *
 * @example
 * const { trace } = require('@opentelemetry/api');
 * const { otelHooks } = require('webauthn-passkey/integrations/openTelemetry');
 *
 * const wa = new WebAuthn({
 *   // ...
 *   hooks: otelHooks(trace),
 * });
 */
function otelHooks(trace, options = {}) {
  const { tracerName = 'webauthn-passkey', attributes = {} } = options;

  const getTracer = () => {
    if (typeof trace.getTracer !== 'function') return null;
    return trace.getTracer(tracerName);
  };

  const startSpan = (name, ctx) => {
    const tracer = getTracer();
    if (!tracer) return null;

    const span = tracer.startSpan(name, {
      attributes: {
        'webauthn.username': ctx.username || 'anonymous',
        'webauthn.rpId': ctx.rpId,
        'webauthn.origin': ctx.origin,
        'webauthn.aaguid': ctx.aaguid,
        'webauthn.algorithm': ctx.algorithm,
        'webauthn.challengeKey': ctx.challengeKey ? 'present' : 'absent',
        ...attributes,
      },
    });

    return span;
  };

  const recordOutcome = (span, ctx, err) => {
    if (!span) return;
    if (err) {
      span.recordException(err);
      span.setStatus({ code: 2, message: err.message });
      span.setAttribute('webauthn.error.code', err.code || 'UNKNOWN');
    } else {
      span.setStatus({ code: 1 });
    }
    if (typeof ctx.durationMs === 'number') {
      span.setAttribute('webauthn.durationMs', ctx.durationMs);
    }
    span.end();
  };

  // Track active spans in a WeakMap keyed by ctx object
  const activeSpans = new WeakMap();

  return {
    onRegistrationAttempt: (ctx) => {
      const span = startSpan('webauthn.register', ctx);
      if (span) activeSpans.set(ctx, span);
    },
    onRegistrationSuccess: (ctx) => {
      const span = activeSpans.get(ctx);
      recordOutcome(span, ctx, null);
    },
    onRegistrationFailure: (ctx) => {
      const span = activeSpans.get(ctx);
      recordOutcome(span, ctx, ctx.error);
    },
    onLoginAttempt: (ctx) => {
      const span = startSpan('webauthn.login', ctx);
      if (span) activeSpans.set(ctx, span);
    },
    onLoginSuccess: (ctx) => {
      const span = activeSpans.get(ctx);
      recordOutcome(span, ctx, null);
    },
    onLoginFailure: (ctx) => {
      const span = activeSpans.get(ctx);
      recordOutcome(span, ctx, ctx.error);
    },
  };
}

module.exports = { otelHooks };
