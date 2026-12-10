import { ref, shallowRef, onMounted, onBeforeUnmount, computed } from 'vue';
import { WebAuthnClient } from '../../frontend/WebAuthnClient.js';
import { ConditionalMediation } from '../../frontend/ConditionalMediation.js';
import { Capabilities } from '../../frontend/Capabilities.js';

/**
 * Vue composable — wraps WebAuthnClient in reactive state.
 *
 * @example
 * const { register, login, loading, error } = usePasskey({ endpoints });
 */
export function usePasskey({ endpoints, transport } = {}) {
  const client = shallowRef(new WebAuthnClient({ endpoints, transport }));
  const loading = ref(false);
  const error = ref(null);

  async function register(username, displayName = username) {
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

/**
 * Vue composable — passkey autofill.
 *
 * @example
 * const { inputRef } = useConditionalMediation({
 *   client,
 *   onCredential: (result) => console.log(result.username),
 * });
 */
export function useConditionalMediation({ client, onCredential, onError } = {}) {
  const supported = ref(false);
  const listening = ref(false);
  const inputRef = ref(null);
  let mediator = null;
  let stopFn = null;

  onMounted(async () => {
    const caps = await Capabilities.detect();
    supported.value = caps.conditionalMediation;
  });

  onMounted(() => {
    if (!supported.value || !inputRef.value) return;
    mediator = new ConditionalMediation(client.value || client);
    listening.value = true;

    mediator
      .listen({
        input: inputRef.value,
        onCredential: (result, cred) => {
          listening.value = false;
          onCredential?.(result, cred);
        },
        onError: (err) => {
          listening.value = false;
          onError?.(err);
        },
      })
      .then((stop) => { stopFn = stop; });
  });

  onBeforeUnmount(() => {
    if (mediator) mediator.stop();
    if (stopFn) stopFn();
  });

  return { inputRef, supported, listening };
}

export { WebAuthnClient, ConditionalMediation, Capabilities };
