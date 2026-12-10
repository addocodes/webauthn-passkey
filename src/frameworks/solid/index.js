import { createSignal, onMount, onCleanup } from 'solid-js';
import { WebAuthnClient } from '../../frontend/WebAuthnClient.js';
import { ConditionalMediation } from '../../frontend/ConditionalMediation.js';
import { Capabilities } from '../../frontend/Capabilities.js';

/**
 * Solid hook — wraps WebAuthnClient with createSignal-based state.
 *
 * @example
 * const { register, login, loading, error } = usePasskey({ endpoints });
 */
export function usePasskey({ endpoints, transport } = {}) {
  const client = new WebAuthnClient({ endpoints, transport });
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal(null);

  async function register(username, displayName = username) {
    setLoading(true);
    setError(null);
    try {
      return await client.register(username, displayName);
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }

  async function login(username) {
    setLoading(true);
    setError(null);
    try {
      return await client.login(username);
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }

  return { client, register, login, loading, error };
}

/**
 * Solid primitive — attaches passkey autofill to an input ref.
 *
 * @example
 * let input;
 * useConditionalMediation({ input: () => input, client, onCredential });
 * <input ref={input} autocomplete="username webauthn" />
 */
export function useConditionalMediation({ input, client, onCredential, onError } = {}) {
  const [supported, setSupported] = createSignal(false);
  const [listening, setListening] = createSignal(false);
  let mediator = null;
  let stopFn = null;

  onMount(async () => {
    const caps = await Capabilities.detect();
    setSupported(caps.conditionalMediation);

    const el = typeof input === 'function' ? input() : input;
    if (!el || !caps.conditionalMediation) return;

    mediator = new ConditionalMediation(client);
    setListening(true);
    stopFn = await mediator.listen({
      input: el,
      onCredential: (result, cred) => {
        setListening(false);
        onCredential?.(result, cred);
      },
      onError: (err) => {
        setListening(false);
        onError?.(err);
      },
    });
  });

  onCleanup(() => {
    if (mediator) mediator.stop();
    if (stopFn) stopFn();
  });

  return { supported, listening };
}

export { WebAuthnClient, ConditionalMediation, Capabilities };
