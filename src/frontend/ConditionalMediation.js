import { Base64Url } from './Base64Url.js';

export class ConditionalMediation {
  constructor(client, { endpoints, transport } = {}) {
    if (!client) throw new Error('WebAuthnClient instance required');
    this.client = client;
    this.endpoints = endpoints || client.endpoints;
    this.transport = transport || client.transport;
    this._abortController = null;
    this._active = false;
  }

  async listen({ input, onCredential, onError } = {}) {
    if (!input) throw new Error('input element required');
    if (typeof onCredential !== 'function') throw new Error('onCredential callback required');

    if (!window.PublicKeyCredential) {
      onError?.(new Error('WebAuthn not supported'));
      return () => {};
    }

    if (typeof PublicKeyCredential.isConditionalMediationAvailable === 'function') {
      const available = await PublicKeyCredential.isConditionalMediationAvailable();
      if (!available) {
        onError?.(new Error('Conditional mediation not available in this browser'));
        return () => {};
      }
    }

    let options;
    try {
      options = await this.transport(
        this.endpoints.loginOptions(''),
        { method: 'GET' }
      );
    } catch (err) {
      onError?.(err);
      return () => {};
    }

    const prepared = ConditionalMediation._prepareOptions(options.publicKey);

    this._abortController = new AbortController();
    this._active = true;

    const stop = () => {
      this._active = false;
      try { this._abortController.abort(); } catch {}
      this._abortController = null;
    };

    (async () => {
      try {
        const credential = await navigator.credentials.get({
          publicKey: prepared,
          mediation: 'conditional',
          signal: this._abortController.signal,
        });

        if (!this._active) return;

        const response = ConditionalMediation._serializeCredential(credential);
        const verifyResult = await this.transport(
          this.endpoints.loginVerify(),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              challengeKey: options.challengeKey,
              response,
            }),
          }
        );

        this._active = false;
        onCredential(verifyResult, credential);
      } catch (err) {
        if (!this._active) return;   // intentional abort
        this._active = false;
        if (err.name !== 'AbortError') onError?.(err);
      }
    })();

    return stop;
  }

  stop() {
    if (this._abortController) {
      try { this._abortController.abort(); } catch {}
      this._abortController = null;
    }
    this._active = false;
  }

  static _prepareOptions(pk) {
    return {
      ...pk,
      challenge: Base64Url.decode(pk.challenge),
      allowCredentials: (pk.allowCredentials || []).map((c) => ({
        ...c,
        id: Base64Url.decode(c.id),
      })),
    };
  }

  static _serializeCredential(cred) {
    return {
      id: cred.id,
      rawId: Base64Url.encode(cred.rawId),
      type: cred.type,
      response: {
        clientDataJSON: Base64Url.encode(cred.response.clientDataJSON),
        authenticatorData: Base64Url.encode(cred.response.authenticatorData),
        signature: Base64Url.encode(cred.response.signature),
        userHandle: cred.response.userHandle
          ? Base64Url.encode(cred.response.userHandle)
          : null,
      },
      clientExtensionResults: cred.getClientExtensionResults(),
    };
  }
}
