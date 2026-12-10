import { ref, shallowRef, onMounted, onBeforeUnmount } from 'vue';
import { WebAuthnClient } from '../../frontend/WebAuthnClient.js';
import { ConditionalMediation } from '../../frontend/ConditionalMediation.js';
import { Capabilities } from '../../frontend/Capabilities.js';

/**
 * Nuxt composable — auto-importable when this file lives in composables/.
 * Same API as the Vue composable, but with SSR-safe guards.
 */
export function usePasskey({ endpoints, transport } = {}) {
  const client = shallowRef(null);
  const loading = ref(false);
  const error = ref(null);

  onMounted(() => {
    client.value = new WebAuthnClient({ endpoints, transport });
  });

  async function register(username, displayName = username) {
    if (!client.value) throw new Error('Passkey client not ready (SSR)');
    loading.value = true;
    error.value = null;
    try {
      return await client.value.register(username, displayName);
    } catch (e) {
      error.value = e.message;
      throw e;
    } finally {
      loading.value = false;
    }
  }

  async function login(username) {
    if (!client.value) throw new Error('Passkey client not ready (SSR)');
    loading.value = true;
    error.value = null;
    try {
      return await client.value.login(username);
    } catch (e) {
      error.value = e.message;
      throw e;
    } finally {
      loading.value = false;
    }
  }

  return { client, register, login, loading, error };
}

export function useConditionalMediation({ client, onCredential, onError } = {}) {
  const supported = ref(false);
  const listening = ref(false);
  const inputRef = ref(null);
  let mediator = null;
  let stopFn = null;

  onMounted(async () => {
    const caps = await Capabilities.detect();
    supported.value = caps.conditionalMediation;

    if (!supported.value || !inputRef.value) return;
    const c = client.value || client;
    if (!c) return;

    mediator = new ConditionalMediation(c);
    listening.value = true;
    stopFn = await mediator.listen({
      input: inputRef.value,
      onCredential: (result, cred) => {
        listening.value = false;
        onCredential?.(result, cred);
      },
      onError: (err) => {
        listening.value = false;
        onError?.(err);
      },
    });
  });

  onBeforeUnmount(() => {
    if (mediator) mediator.stop();
    if (stopFn) stopFn();
  });

  return { inputRef, supported, listening };
}

export { WebAuthnClient, ConditionalMediation, Capabilities };
