'use client';

import { useMemo, useState, useCallback, useEffect } from 'react';
import { WebAuthnClient } from '../../frontend/WebAuthnClient.js';
import { ConditionalMediation } from '../../frontend/ConditionalMediation.js';
import { Capabilities } from '../../frontend/Capabilities.js';

/**
 * Next.js hook — same as React hook, but marked 'use client' at the top
 * so it can be safely imported from any Next.js App Router component.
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
      .then((stop) => setStopFn(() => stop));

    return () => mediator.stop();
  }, [ref, client, supported, onCredential, onError]);

  return { ref: setRef, supported, listening, stop: stopFn };
}

export { WebAuthnClient, ConditionalMediation, Capabilities };
