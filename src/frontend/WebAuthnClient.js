import { Base64Url } from './Base64Url.js';

export class WebAuthnClient {
  constructor({ endpoints, transport } = {}) {
    if (!endpoints) throw new Error('endpoints required');
    this.endpoints = endpoints;
    this.transport = transport || WebAuthnClient.defaultTransport;
  }

  static async defaultTransport(url, init) {
    const res = await fetch(url, init);
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
    return body;
  }

  async register(username, displayName) {
    const { challengeKey, publicKey } = await this.transport(
      this.endpoints.registerOptions(username, displayName),
      { method: 'GET' }
    );

    const prepared = WebAuthnClient.prepareRegistration(publicKey);
    const credential = await navigator.credentials.create({ publicKey: prepared });
    const response = WebAuthnClient.serializeRegistration(credential);

    return this.transport(this.endpoints.registerVerify(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeKey, username, response }),
    });
  }

  async login(username) {
    const { challengeKey, publicKey } = await this.transport(
      this.endpoints.loginOptions(username),
      { method: 'GET' }
    );

    const prepared = WebAuthnClient.prepareLogin(publicKey);
    const credential = await navigator.credentials.get({ publicKey: prepared });
    const response = WebAuthnClient.serializeLogin(credential);

    return this.transport(this.endpoints.loginVerify(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeKey, username, response }),
    });
  }

  static prepareRegistration(pk) {
    return {
      ...pk,
      challenge: Base64Url.decode(pk.challenge),
      user: { ...pk.user, id: Base64Url.decode(pk.user.id) },
      excludeCredentials: (pk.excludeCredentials || []).map((c) => ({
        ...c, id: Base64Url.decode(c.id),
      })),
    };
  }

  static prepareLogin(pk) {
    return {
      ...pk,
      challenge: Base64Url.decode(pk.challenge),
      allowCredentials: (pk.allowCredentials || []).map((c) => ({
        ...c, id: Base64Url.decode(c.id),
      })),
    };
  }

  static serializeRegistration(cred) {
    return {
      id: cred.id,
      rawId: Base64Url.encode(cred.rawId),
      type: cred.type,
      response: {
        clientDataJSON: Base64Url.encode(cred.response.clientDataJSON),
        attestationObject: Base64Url.encode(cred.response.attestationObject),
      },
      clientExtensionResults: cred.getClientExtensionResults(),
    };
  }

  static serializeLogin(cred) {
    return {
      id: cred.id,
      rawId: Base64Url.encode(cred.rawId),
      type: cred.type,
      response: {
        clientDataJSON: Base64Url.encode(cred.response.clientDataJSON),
        authenticatorData: Base64Url.encode(cred.response.authenticatorData),
        signature: Base64Url.encode(cred.response.signature),
        userHandle: cred.response.userHandle
          ? Base64Url.encode(cred.response.userHandle) : null,
      },
      clientExtensionResults: cred.getClientExtensionResults(),
    };
  }
}
