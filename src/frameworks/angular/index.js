import { WebAuthnClient } from '../../frontend/WebAuthnClient.js';
import { ConditionalMediation } from '../../frontend/ConditionalMediation.js';
import { Capabilities } from '../../frontend/Capabilities.js';

/**
 * Angular injectable service. Framework-agnostic at the JS level —
 * users can also just instantiate it directly.
 *
 * @example
 * import { PasskeyService } from 'webauthn-passkey/angular';
 *
 * constructor(private passkey: PasskeyService) {}
 * async login() { await this.passkey.login('liora'); }
 */
export class PasskeyService {
  constructor({ endpoints, transport } = {}) {
    this.client = new WebAuthnClient({ endpoints, transport });
    this.loading = false;
    this.error = null;
  }

  async register(username, displayName = username) {
    this.loading = true;
    this.error = null;
    try {
      return await this.client.register(username, displayName);
    } catch (e) {
      this.error = e.message;
      throw e;
    } finally {
      this.loading = false;
    }
  }

  async login(username) {
    this.loading = true;
    this.error = null;
    try {
      return await this.client.login(username);
    } catch (e) {
      this.error = e.message;
      throw e;
    } finally {
      this.loading = false;
    }
  }

  async detectCapabilities() {
    return Capabilities.detect();
  }

  createConditionalMediator() {
    return new ConditionalMediation(this.client);
  }
}

/**
 * Angular NgModule to register the service.
 * Requires @angular/core as peer dependency.
 */
export function createPasskeyModule(NgModule, CommonModule) {
  class PasskeyModule {}
  PasskeyModule.annotations = [
    new NgModule({
      imports: [CommonModule],
      providers: [PasskeyService],
    }),
  ];
  return PasskeyModule;
}

export { WebAuthnClient, ConditionalMediation, Capabilities };
