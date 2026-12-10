import { writable, derived } from 'svelte/store';
import { WebAuthnClient } from '../../frontend/WebAuthnClient.js';
import { ConditionalMediation } from '../../frontend/ConditionalMediation.js';
import { Capabilities } from '../../frontend/Capabilities.js';

/**
 * Svelte store — wraps WebAuthnClient in reactive stores.
 *
 * @example
 * import { passkeyStore } from 'webauthn-passkey/svelte';
 * const { register, login, loading, error } = passkeyStore({ endpoints });
 */
export function passkeyStore({ endpoints, transport } = {}) {
  const client = new WebAuthnClient({ endpoints, transport });

  const loading = writable(false);
  const error = writable(null);
  const user = writable(null);

  async function register(username, displayName = username) {
    loading.set(true);
    error.set(null);
    try {
      const result = await client.register(username, displayName);
      user.set(result.username);
      return result;
    } catch (e) {
      error.set(e.message);
      throw e;
    } finally {
      loading.set(false);
    }
  }

  async function login(username) {
    loading.set(true);
    error.set(null);
    try {
      const result = await client.login(username);
      user.set(result.username);
      return result;
    } catch (e) {
      error.set(e.message);
      throw e;
    } finally {
      loading.set(false);
    }
  }

  function logout() {
    user.set(null);
    error.set(null);
  }

  const authenticated = derived(user, ($user) => $user !== null);

  return {
    client,
    register,
    login,
    logout,
    loading,
    error,
    user,
    authenticated,
  };
}

/**
 * Svelte action — attaches passkey autofill to an input element.
 *
 * @example
 * <input use:conditionalMediation={{ client, onCredential }} autocomplete="username webauthn" />
 */
export function conditionalMediation(node, { client, onCredential, onError } = {}) {
  let mediator = null;
  let stopFn = null;

  async function start() {
    const caps = await Capabilities.detect();
    if (!caps.conditionalMediation) return;

    mediator = new ConditionalMediation(client);
    stopFn = await mediator.listen({
      input: node,
      onCredential: (result, cred) => onCredential?.(result, cred),
      onError: (err) => onError?.(err),
    });
  }

  start();

  return {
    update(newOptions) {
      if (mediator) mediator.stop();
      if (stopFn) stopFn();
      client = newOptions.client;
      onCredential = newOptions.onCredential;
      onError = newOptions.onError;
      start();
    },
    destroy() {
      if (mediator) mediator.stop();
      if (stopFn) stopFn();
    },
  };
}

export { WebAuthnClient, ConditionalMediation, Capabilities };
