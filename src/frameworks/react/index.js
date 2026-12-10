import { useMemo, useState, useCallback, useEffect } from 'react';
import { WebAuthnClient } from '../../frontend/WebAuthnClient.js';
import { ConditionalMediation } from '../../frontend/ConditionalMediation.js';
import { Capabilities } from '../../frontend/Capabilities.js';

/**
 * React hook — manages a single WebAuthnClient instance + loading/error state.
 *
 * @example
 * const { register, login, loading, error } = usePasskey({
 *   endpoints: {
 *     registerOptions: (u) => `/api/register/options?username=${u}`,
 *     registerVerify: () => '/api/register/verify',
 *     loginOptions: (u) => `/api/login/options?username=${u}`,
 *     loginVerify: () => '/api/login/verify',
 *   },
 * });
 */
export function usePasskey({ endpoints, transport } = {}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const client = useMemo(
    () => new WebAuthnClient({ endpoints, transport }),
    [endpoints, transport]
  );

  const register = useCallback(
    async (username, displayName = username) => {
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
    },
    [client]
  );

  const login = useCallback(
    async (username) => {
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
    },
    [client]
  );

  return { client, register, login, loading, error };
}

export function useConditionalMediation({ client, onCredential, onError } = {}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [stopFn, setStopFn] = useState(null);
  const [ref, setRef] = useState(null);

  useEffect(() => {
    let mounted = true;
    Capabilities.detect().then((caps) => {
      if (mounted) setSupported(caps.conditionalMediation);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!ref || !client || !supported) return;
    const mediator = new ConditionalMediation(client);
    setListening(true);

    mediator
      .listen({
        input: ref,
        onCredential: (result, cred) => {
          setListening(false);
          onCredential?.(result, cred);
        },
        onError: (err) => {
          setListening(false);
          onError?.(err);
        },
      })
      .then((stop) => {
        setStopFn(() => stop);
      });

    return () => {
      mediator.stop();
    };
  }, [ref, client, supported, onCredential, onError]);

  return { ref: setRef, supported, listening, stop: stopFn };
}

/**
 * Ready-made login button — autofill + click fallback in one component.
 *
 * @example
 * <PasskeyButton
 *   client={client}
 *   username="liora"
 *   onSuccess={(result) => console.log('Welcome', result.username)}
 * />
 */
export function PasskeyButton({
  client,
  username,
  displayName,
  onSuccess,
  onError,
  children,
  className,
  style,
  ...rest
}) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    try {
      const result = username
        ? await client.login(username)
        : await client.register(displayName || 'Unknown');
      onSuccess?.(result);
    } catch (e) {
      onError?.(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      {...rest}
      className={className}
      style={style}
      onClick={handleClick}
      disabled={busy || rest.disabled}
    >
      {busy ? 'Waiting for biometric prompt…' : (children || 'Sign in with passkey')}
    </button>
  );
}

export { WebAuthnClient, ConditionalMediation, Capabilities };
